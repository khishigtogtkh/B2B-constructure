"use client"

import { useCart } from "@/lib/context/cart-context"
import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import { convertToLocale } from "@/lib/util/money"
import AppliedPromotions from "@/modules/cart/components/applied-promotions"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import ItemsTemplate from "@/modules/cart/templates/items"
import StoreIcon from "@/modules/common/icons/store-icon"
import nav from "@/modules/layout/templates/nav/nav.module.css"
import FreeShippingPriceNudge from "@/modules/shipping/components/free-shipping-price-nudge"
import { B2BCustomer } from "@/types"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import { StoreCart } from "@medusajs/types"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import * as Dialog from "@radix-ui/react-dialog"
import EmptyCartMessage from "../empty-cart-message"
import Summary from "../../templates/summary"
import styles from "../../cart.module.css"

type CartDrawerProps = {
  customer: B2BCustomer | null
  freeShippingPrices: StoreFreeShippingPrice[]
}

export default function CartDrawer({ customer, freeShippingPrices }: CartDrawerProps) {
  const [open, setOpen] = useState(false)
  const { cart } = useCart()
  const items = cart?.items ?? []
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const previous = useRef(totalItems)
  const pathname = usePathname()
  const close = () => setOpen(false)

  useEffect(() => {
    const added = totalItems > previous.current
    previous.current = totalItems
    if (added && !/\/(cart|account|categories|products|search)(\/|$)/.test(pathname)
      && !/^\/[a-z]{2}\/?$/.test(pathname)) {
      setOpen(true)
    }
  }, [pathname, totalItems])

  useEffect(() => setOpen(false), [pathname])

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={nav.action} aria-label={`Сагс, ${totalItems} бараа`}>
        <StoreIcon name="cart" size={22} />
        <span>
          {cart && totalItems
            ? convertToLocale({ amount: cart.item_subtotal ?? 0, currency_code: cart.currency_code })
            : "Сагс"}
        </span>
        <b className={nav.count}>{totalItems > 99 ? "99+" : totalItems}</b>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={"store-ui " + styles.drawer} aria-describedby={undefined}>
          <header>
            <Dialog.Title>Миний сагс <span>{totalItems} бараа</span></Dialog.Title>
            <Dialog.Close aria-label="Сагс хаах"><StoreIcon name="close" size={20} /></Dialog.Close>
          </header>
          <div className={styles.scroll}>
            {cart && totalItems > 0 ? (
              <>
                {!!cart.approvals?.length && <ApprovalStatusBanner cart={cart} />}
                {!!cart.promotions?.length && <AppliedPromotions promotions={cart.promotions} />}
                <ItemsTemplate cart={cart} />
                {!!freeShippingPrices?.length && (
                  <FreeShippingPriceNudge
                    variant="inline"
                    cart={cart as StoreCart}
                    freeShippingPrices={freeShippingPrices}
                  />
                )}
              </>
            ) : <EmptyCartMessage onBrowse={close} />}
          </div>
          {cart && totalItems > 0 && (
            <Summary
              drawer
              customer={customer}
              spendLimitExceeded={checkSpendingLimit(cart, customer)}
              onClose={close}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
