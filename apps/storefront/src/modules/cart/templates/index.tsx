"use client"

import { useCart } from "@/lib/context/cart-context"
import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import EmptyCartMessage from "@/modules/cart/components/empty-cart-message"
import SignInPrompt from "@/modules/cart/components/sign-in-prompt"
import ItemsTemplate from "@/modules/cart/templates/items"
import Summary from "@/modules/cart/templates/summary"
import { B2BCustomer } from "@/types/global"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "../cart.module.css"

export default function CartTemplate({
  customer, isReset,
}: {
  customer: B2BCustomer | null
  isReset?: boolean
}) {
  const { cart } = useCart()
  const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  return (
    <div className={"store-ui " + styles.page} data-testid="cart-container">
      <div className={styles.wrap}>
        <LocalizedClientLink href="/store" className={styles.back}>
          <StoreIcon name="left" size={16} /> Бараа үргэлжлүүлэн үзэх
        </LocalizedClientLink>
        <h1>Миний сагс {count > 0 && <span>{count} бараа</span>}</h1>
        {cart && count > 0 ? (
          <div className={styles.grid}>
            <div className={styles.list}>
              {!customer && <SignInPrompt />}
              {!!cart.approvals?.length && <ApprovalStatusBanner cart={cart} />}
              <div className="store-panel">
                <ItemsTemplate cart={cart} />
              </div>
            </div>
            <Summary customer={customer} spendLimitExceeded={checkSpendingLimit(cart, customer)} />
          </div>
        ) : (
          <div>
            {isReset && (
              <p className={styles.warning} data-testid="cart-reset-message">
                Таны өмнөх сагсны үнэ, бараа хуучирсан тул шинэ сагс нээлээ.
                Бараагаа дахин нэмнэ үү.
              </p>
            )}
            <EmptyCartMessage />
          </div>
        )}
      </div>
    </div>
  )
}
