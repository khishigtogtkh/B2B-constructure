"use client"

import { sizeAndUnit } from "@/lib/util/size-and-unit"
import { useSession } from "@/lib/context/session-context"
import { useAddToCart } from "@/lib/hooks/use-add-to-cart"
import { useCustomerPrices } from "@/lib/hooks/use-customer-prices"
import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { canOrder } from "@/modules/home/availability"
import { priceOf, Stepper } from "@/modules/products/components/product-card"
import type { StoreProduct, StoreProductVariant } from "@medusajs/types"
import { useParams } from "next/navigation"
import { useState } from "react"
import styles from "./product-buy.module.css"

/** With more sizes than this the cards become one dropdown. */
const MAX_CARDS = 6

/** "9.5 мм, 1.2 × 2.5 м" is shown as a big first part and a small rest. */
function sizeParts(variant: StoreProductVariant) {
  const { size } = sizeAndUnit(variant)
  const [main, ...rest] = (size || variant.title || "").split(", ")
  return { main, rest: rest.join(", ") }
}

export default function ProductBuy({
  product: publicProduct,
  regionId,
}: {
  product: StoreProduct
  regionId: string
}) {
  const [product] = useCustomerPrices([publicProduct], regionId)
  const { cart } = useSession()
  const variants = product.variants ?? []
  const [id, setId] = useState(() => variants.find(canOrder)?.id)
  const variant = variants.find((v) => v.id === id) || variants[0]
  const soldOut = !variants.some(canOrder)

  const lines = (cart?.items ?? []).flatMap((item) => {
    const variantId = item.variant_id ?? item.variant?.id
    return variants.some((v) => v.id === variantId)
      ? [{ variantId, quantity: item.quantity, price: item.unit_price }]
      : []
  })
  const inCart = lines.reduce((sum, line) => sum + line.quantity, 0)
  const label = variants.some((v) => /\d/.test(sizeAndUnit(v).size))
    ? "Хэмжээ"
    : "Төрөл"
  const wide = variants.some((v) => sizeParts(v).main.length > 10)

  return (
    <div className={styles.buy} data-out={soldOut || undefined}>
      {soldOut && <span className="sr-only">Дууссан</span>}
      {variants.length > MAX_CARDS ? (
        <div className={styles.sizes}>
          <div className={styles.label}>{label}</div>
          <div className={styles.pick}>
            <span aria-hidden="true">{sizeAndUnit(variant).size}</span>
            <svg width="14" height="9" aria-hidden="true">
              <path
                d="m1 1 6 6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
            </svg>
            {/* Invisible on top, so the closed box shows the size only. */}
            <select
              aria-label={label}
              value={variant.id}
              disabled={soldOut}
              onChange={(e) => setId(e.target.value)}
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id} disabled={!canOrder(v)}>
                  {sizeAndUnit(v).size +
                    " — " +
                    (canOrder(v) ? priceOf(v) : "дууссан")}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : variants.length > 1 ? (
        <fieldset className={styles.sizes}>
          <legend className={styles.label}>{label}</legend>
          <div className={styles.cards} data-wide={wide || undefined}>
            {variants.map((v) => {
              const { main, rest } = sizeParts(v)
              const count = lines.find((l) => l.variantId === v.id)?.quantity
              return (
                <label key={v.id} className={styles.card}>
                  <input
                    type="radio"
                    name="size"
                    value={v.id}
                    checked={!soldOut && v.id === variant.id}
                    disabled={!canOrder(v)}
                    onChange={() => setId(v.id)}
                  />
                  <b>{main}</b>
                  {rest && <span>{rest}</span>}
                  <em>{priceOf(v) ?? "Үнэ оруулаагүй"}</em>
                  {!!count && (
                    <i>
                      <span className="sr-only">Сагсанд </span>
                      {count}
                    </i>
                  )}
                  {!canOrder(v) && <span className="sr-only">Дууссан</span>}
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : null}
      <Order
        key={variant?.id}
        product={product}
        variant={variant}
        regionId={regionId}
        single={variants.length === 1}
      />
      {inCart > 0 && cart && (
        <div className={styles.inCart}>
          <span>
            Сагсанд {inCart},{" "}
            {convertToLocale({
              amount: lines.reduce((sum, l) => sum + l.quantity * l.price, 0),
              currency_code: cart.currency_code,
            })}
          </span>
          <LocalizedClientLink href="/cart">Сагс үзэх</LocalizedClientLink>
        </div>
      )}
    </div>
  )
}

function Order({
  product,
  variant,
  regionId,
  single,
}: {
  product: StoreProduct
  variant?: StoreProductVariant
  regionId: string
  single: boolean
}) {
  const { countryCode } = useParams<{ countryCode: string }>()
  const { limited, left, pending, added, add } = useAddToCart({
    product,
    variant,
    regionId,
  })
  const [quantity, setQuantity] = useState(1)
  const { size, unit } = sizeAndUnit(variant)
  const price = variant?.calculated_price
  const available = !!variant && canOrder(variant)
  const canAdd = available && left > 0
  const amount = canAdd ? Math.min(quantity, left) : 0

  return (
    // Without JavaScript the form posts to the cart by itself.
    <form
      method="post"
      action={`/${countryCode}/cart/add`}
      className={styles.order}
      onSubmit={(e) => {
        e.preventDefault()
        if (!canAdd || pending) return
        add(amount)
        setQuantity(1)
      }}
      {...{
        toolname: "add_to_cart",
        tooldescription: "Сонгосон хэмжээний тоог оруулж сагсанд нэмнэ.",
      }}
    >
      <div className={styles.price}>
        {priceOf(variant) ?? "Үнэ оруулаагүй"}
        {(unit || (single && size)) && (
          <small>
            {unit && ` / ${unit}`}
            {single && size && (unit ? ", " : " ") + size}
          </small>
        )}
      </div>
      <div className={styles.bar}>
        <Stepper
          className={styles.stepper}
          name={variant && `quantity[${variant.id}]`}
          label={product.title}
          value={amount}
          min={1}
          max={left}
          disabled={!canAdd}
          onChange={setQuantity}
        />
        <button
          type="submit"
          className={styles.add}
          data-added={added || undefined}
          disabled={!canAdd && !pending}
          data-testid="add-product-button"
        >
          <span aria-live="polite">
            {pending
              ? added
                ? `✓ ${pending.add} нэмлээ`
                : "Нэмж байна…"
              : available && !left
              ? "Үлдэгдэл бүгд сагсанд байна"
              : "Сагсанд нэмэх"}
          </span>
          {!pending && amount > 0 && price && (
            <span className={styles.total}>
              {convertToLocale({
                amount: price.calculated_amount! * amount,
                currency_code: price.currency_code!,
              })}
            </span>
          )}
        </button>
      </div>
      {canAdd && limited && left > 1 && amount === left && (
        <p className={styles.limit}>Авах боломжтой дээд тоо: {left}</p>
      )}
    </form>
  )
}
