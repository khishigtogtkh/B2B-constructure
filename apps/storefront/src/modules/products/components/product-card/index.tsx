"use client"

import { useAddToCart } from "@/lib/hooks/use-add-to-cart"
import { deleteLineItem, updateLineItem } from "@/lib/data/cart"
import { convertToLocale } from "@/lib/util/money"
import { productHref } from "@/lib/util/catalog-variant"
import { sizeAndUnit } from "@/lib/util/size-and-unit"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { canOrder } from "@/modules/home/availability"
import StoreIcon from "@/modules/common/icons/store-icon"
import Thumbnail from "@/modules/products/components/thumbnail"
import type { StoreProduct, StoreProductVariant } from "@medusajs/types"
import { toast } from "@medusajs/ui"
import { useRef, useState } from "react"
import styles from "./product-card.module.css"

export function priceOf(variant?: StoreProductVariant) {
  const price = variant?.calculated_price
  return price?.calculated_amount == null
    ? null
    : convertToLocale({
        amount: price.calculated_amount,
        currency_code: price.currency_code!,
      })
}

export default function ProductCard({
  product,
  regionId,
  initialVariantId,
  list = false,
  locked = false,
  showSku = false,
  footer,
}: {
  product: StoreProduct
  regionId: string
  /** Shown first even when sold out. By default the first one in stock is. */
  initialVariantId?: string
  list?: boolean
  /** Keeps the chosen size from changing. */
  locked?: boolean
  showSku?: boolean
  footer?: (variant?: StoreProductVariant) => React.ReactNode
}) {
  const variants = product.variants || []
  const [id, setId] = useState(
    () => initialVariantId || variants.find(canOrder)?.id
  )
  const variant = variants.find((v) => v.id === id) || variants[0]
  const { size, unit } = sizeAndUnit(variant)
  const price = priceOf(variant)
  const available = !!variant && canOrder(variant)
  const preorder =
    available &&
    variant?.manage_inventory &&
    variant.allow_backorder &&
    (variant.inventory_quantity ?? 0) <= 0
  const status = !price
    ? "Үнэ байхгүй"
    : !available
    ? "Дууссан"
    : preorder
    ? "Урьдчилсан"
    : null

  return (
    <article
      className={`store-ui store-panel ${styles.card}`}
      data-list={list || undefined}
      data-out={!available || undefined}
    >
      <div className={styles.inner}>
        <div className={styles.photo}>
          {/* Nearly everything is in stock, so only the exceptions are marked. */}
          {status && (
            <span
              className={styles.stock}
              data-preorder={preorder || undefined}
            >
              {status}
            </span>
          )}
          <Thumbnail
            size="square"
            thumbnail={product.thumbnail}
            images={product.images}
          />
        </div>
        <div className={styles.info}>
          <h2>
            {/* Stretched over the whole card in CSS. */}
            <LocalizedClientLink
              prefetch={false}
              href={productHref(
                product.handle,
                variants.length > 1 ? variant?.id : undefined
              )}
            >
              {product.title}
            </LocalizedClientLink>
          </h2>
          {showSku && variant?.sku && (variants.length > 1 || size) && (
            <p className="mb-2 text-xs break-all text-[var(--store-muted)]">
              Код · {variant.sku}
            </p>
          )}
          {variants.length > 1 ? (
            <div className={styles.pick} data-locked={locked || undefined}>
              <span aria-hidden="true">{size}</span>
              <StoreIcon name="down" size={16} />
              {/* Invisible on top, so the closed box shows the size only. */}
              <select
                aria-label={product.title + " — хэмжээ, төрөл"}
                value={variant.id}
                disabled={locked || !variants.some(canOrder)}
                onChange={(e) => setId(e.target.value)}
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id} disabled={!canOrder(v)}>
                    {(sizeAndUnit(v).size || v.title) +
                      " — " +
                      (!priceOf(v)
                        ? "үнэ байхгүй"
                        : canOrder(v)
                        ? priceOf(v)
                        : "дууссан")}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className={styles.size} title={size}>
              {size || variant?.sku}
            </div>
          )}
        </div>
        <div className={styles.order}>
          <div className={styles.price}>
            <span>{price ?? "Үнэ оруулаагүй"}</span>
            {price && unit && <small> / {unit}</small>}
          </div>
          <Buy
            key={variant?.id}
            product={product}
            variant={variant}
            regionId={regionId}
            available={available}
          />
          {footer && <div className={styles.footer}>{footer(variant)}</div>}
        </div>
      </div>
    </article>
  )
}

function Buy({
  product,
  variant,
  regionId,
  available,
}: {
  product: StoreProduct
  variant?: StoreProductVariant
  regionId: string
  available: boolean
}) {
  const { line, inCart, stock, left, pending, added, add, refreshSession } =
    useAddToCart({ product, variant, regionId })
  const [quantity, setQuantity] = useState(1)

  // On narrow cards the stepper edits the cart itself. Taps are collected so
  // that going from 1 to 20 sends one request, not nineteen.
  const [draft, setDraft] = useState<number | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const edit = useRef(0)
  function change(next: number) {
    if (!line) return
    const current = ++edit.current
    setDraft(next)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        if (next > 0)
          await updateLineItem({ lineId: line.id, data: { quantity: next } })
        else await deleteLineItem(line.id)
        await refreshSession()
      } catch {
        toast.error("Барааны тоо хэмжээг өөрчилж чадсангүй.")
      }
      if (edit.current === current) setDraft(null)
    }, 500)
  }

  const canAdd = available && left > 0
  return (
    <>
      <div className={styles.buy}>
        <Stepper
          label={product.title}
          value={available ? Math.min(quantity, Math.max(1, left)) : 0}
          min={1}
          max={left}
          disabled={!canAdd}
          onChange={setQuantity}
        />
        <button
          type="button"
          className={`store-button ${styles.add}`}
          data-added={added || undefined}
          disabled={!canAdd || !!pending}
          aria-label={product.title + " — сагсанд нэмэх"}
          title={
            available && !left ? "Үлдэгдэл бүгд таны сагсанд байна" : undefined
          }
          onClick={() => {
            if (canAdd && !pending) {
              add(Math.min(quantity, left))
              setQuantity(1)
            }
          }}
        >
          {!pending && canAdd && <StoreIcon name="cart" size={17} />}
          <span aria-live="polite">
            {!pending
              ? available && !left
                ? "Сагсанд бий"
                : "Сагсанд"
              : !added
              ? "Нэмж байна…"
              : "✓ Нэмлээ"}
          </span>
        </button>
      </div>
      <div className={styles.buyNarrow}>
        {line && draft !== 0 ? (
          <Stepper
            label={product.title}
            value={draft ?? inCart}
            min={0}
            max={stock}
            disabled={false}
            onChange={change}
          />
        ) : (
          <button
            type="button"
            className={`store-button ${styles.add}`}
            aria-label={product.title + " — сагсанд нэмэх"}
            disabled={!canAdd || draft === 0 || !!pending}
            onClick={() => {
              if (!pending) add(1)
            }}
          >
            {!pending && <StoreIcon name="cart" size={17} />}
            {pending ? "Нэмж байна…" : "Сагсанд"}
          </button>
        )}
      </div>
    </>
  )
}

export function Stepper({
  className = styles.stepper,
  name,
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  className?: string
  name?: string
  label: string
  value: number
  min: number
  max: number
  disabled: boolean
  onChange: (value: number) => void
}) {
  // Text while typing, so the field can be empty for a moment.
  const [text, setText] = useState<string | null>(null)
  function commit() {
    if (text === null) return
    const typed = parseInt(text, 10)
    setText(null)
    if (!Number.isNaN(typed)) {
      const next = Math.max(min, Math.min(typed, max))
      if (next !== value) onChange(next)
    }
  }
  return (
    <div className={className}>
      <button
        type="button"
        aria-label={label + " — хасах"}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <input
        name={name}
        aria-label={label + " — тоо ширхэг"}
        inputMode="numeric"
        disabled={disabled}
        value={text ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          if (/^\d{0,9}$/.test(e.target.value)) setText(e.target.value)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return
          e.preventDefault()
          commit()
        }}
      />
      <button
        type="button"
        aria-label={label + " — нэмэх"}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
