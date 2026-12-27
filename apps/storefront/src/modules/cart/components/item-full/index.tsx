"use client"

import { useCart } from "@/lib/context/cart-context"
import { productHref } from "@/lib/util/catalog-variant"
import { convertToLocale } from "@/lib/util/money"
import { sizeAndUnit } from "@/lib/util/size-and-unit"
import AddNoteButton from "@/modules/cart/components/add-note-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreIcon from "@/modules/common/icons/store-icon"
import Thumbnail from "@/modules/products/components/thumbnail"
import { StoreCartLineItem } from "@medusajs/types"
import { useState } from "react"
import styles from "../../cart.module.css"

type ItemProps = {
  item: StoreCartLineItem
  currencyCode: string
  disabled?: boolean
}

export default function ItemFull({ item, currencyCode, disabled }: ItemProps) {
  const { handleDeleteItem, handleUpdateCartQuantity, isUpdatingCart } = useCart()
  const [draft, setDraft] = useState<string | null>(null)
  const locked = disabled || isUpdatingCart
  const { variant, quantity } = item
  const name = item.product_title || item.product?.title || item.title
  const handle = item.product_handle || item.product?.handle
  const href = handle ? productHref(handle, variant?.id || item.variant_id || undefined) : null
  const { size, unit } = sizeAndUnit(variant)
  const price = (amount: number) =>
    convertToLocale({ amount, currency_code: currencyCode })
  const max = variant?.manage_inventory && !variant.allow_backorder
    ? variant.inventory_quantity
    : null
  const limit = Math.max(1, max ?? Number.MAX_SAFE_INTEGER)
  const clamp = (n: number) => Math.max(1, Math.min(limit, n))

  function commit(n: number) {
    setDraft(null)
    if (locked || n === quantity) return
    const next = clamp(n)
    if (next !== quantity) handleUpdateCartQuantity(item.id, next)
  }

  const photo = (
    <Thumbnail thumbnail={item.thumbnail} size="square" type="full" className={styles.photo} />
  )

  return (
    <li className={styles.row}>
      {href ? (
        <LocalizedClientLink href={href} tabIndex={-1} aria-label={name}>
          {photo}
        </LocalizedClientLink>
      ) : photo}
      <div className={styles.info}>
        <strong>{href ? <LocalizedClientLink href={href}>{name}</LocalizedClientLink> : name}</strong>
        {size && <span>{size}</span>}
        <span>{price(item.unit_price)} / {unit || "ш"}</span>
        <AddNoteButton item={item} disabled={locked} />
      </div>
      <div className={styles.stepper} role="group" aria-label={name}>
        <button
          type="button"
          aria-label="Тоо хасах"
          disabled={locked || quantity <= 1}
          onClick={() => commit(quantity - 1)}
        >−</button>
        <input
          inputMode="numeric"
          aria-label={name + " тоо хэмжээ"}
          value={draft ?? quantity}
          disabled={locked}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onBlur={(e) => commit(Number(e.target.value || quantity))}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur()
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault()
              const step = (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1)
              setDraft(String(clamp(Number(draft ?? quantity) + step)))
            }
          }}
        />
        <button
          type="button"
          aria-label="Тоо нэмэх"
          disabled={locked || quantity >= limit}
          onClick={() => commit(quantity + 1)}
        >+</button>
      </div>
      <strong className={styles.amount}>{price(item.unit_price * quantity)}</strong>
      <button
        type="button"
        className={styles.remove}
        aria-label={name + " барааг хасах"}
        disabled={locked}
        onClick={() => handleDeleteItem(item.id)}
      >
        <StoreIcon name="trash" size={18} />
      </button>
    </li>
  )
}
