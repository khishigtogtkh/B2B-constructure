"use client"

import { useCart } from "@/lib/context/cart-context"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import CartToCsvButton from "@/modules/cart/components/cart-to-csv-button"
import CartTotals from "@/modules/cart/components/cart-totals"
import Button from "@/modules/common/components/button"
import Divider from "@/modules/common/components/divider"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import { B2BCustomer } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { convertToLocale } from "@/lib/util/money"
import { useState } from "react"
import styles from "../cart.module.css"

type SummaryProps = {
  customer: B2BCustomer | null
  spendLimitExceeded: boolean
  drawer?: boolean
  onClose?: () => void
}

export default function Summary({ customer, spendLimitExceeded, drawer, onClose }: SummaryProps) {
  const { handleEmptyCart, cart, isUpdatingCart } = useCart()
  const [confirm, setConfirm] = useState(false)
  if (!cart) return null

  const pending = cart.approvals?.some(
    (approval) => approval.status === ApprovalStatusType.PENDING
  )
  const Quote = customer ? RequestQuoteConfirmation : RequestQuotePrompt

  return (
    <aside className={drawer ? styles.footer : "store-panel " + styles.summary}>
      {!drawer && <h2>Захиалгын дүн</h2>}
      <CartTotals cart={cart} updating={isUpdatingCart} />
      {spendLimitExceeded && (
        <p role="alert" className={styles.warning}>
          Худалдан авалтын дээд хязгаар хэтэрсэн байна. Удирдлагаасаа зөвшөөрөл авна уу.
        </p>
      )}
      <div className={drawer ? styles.actions : styles.bar}>
        {!drawer && (
          <span>
            Нийт төлөх
            <strong>{isUpdatingCart ? "…" : convertToLocale({
              amount: cart.total ?? 0,
              currency_code: cart.currency_code,
            })}</strong>
          </span>
        )}
        {spendLimitExceeded || isUpdatingCart ? (
          <button className="store-button" disabled>
            {isUpdatingCart ? "Шинэчилж байна…" : "Дээд хязгаар хэтэрсэн"}
          </button>
        ) : (
          <LocalizedClientLink
            className="store-button"
            href={customer ? "/checkout" : "/login?next=/checkout"}
            data-testid="checkout-button"
            onClick={onClose}
          >
            {customer ? "Захиалга руу шилжих" : "Нэвтэрч захиалах"}
          </LocalizedClientLink>
        )}
      </div>
      {drawer ? (
        <LocalizedClientLink className="store-button" data-tone="secondary" href="/cart" onClick={onClose}>
          Сагс харах
        </LocalizedClientLink>
      ) : (
        <>
          {QUOTES_APPROVALS_ENABLED && (
            <Quote>
              <Button className="w-full" variant="secondary" disabled={pending || isUpdatingCart}>
                Үнийн санал авах
              </Button>
            </Quote>
          )}
          <CartToCsvButton cart={cart} />
          {confirm ? (
            <div className={styles.confirm}>
              <p>Бүх барааг сагснаас хасах уу?</p>
              <button className="store-button" data-tone="secondary" onClick={() => setConfirm(false)}>
                Болих
              </button>
              <button className="store-button" data-tone="danger" disabled={pending || isUpdatingCart}
                onClick={() => { setConfirm(false); handleEmptyCart() }}>
                Хоослох
              </button>
            </div>
          ) : (
            <button className={styles.clear} disabled={pending || isUpdatingCart} onClick={() => setConfirm(true)}>
              Сагс хоослох
            </button>
          )}
        </>
      )}
    </aside>
  )
}
