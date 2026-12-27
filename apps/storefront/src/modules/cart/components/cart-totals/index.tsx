import { convertToLocale } from "@/lib/util/money"
import { B2BCart } from "@/types"
import styles from "../../cart.module.css"

export default function CartTotals({ cart, updating }: { cart: B2BCart; updating?: boolean }) {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: cart.currency_code })
  const rows = [
    { id: "item-subtotal", label: "Барааны дүн", value: cart.item_subtotal ?? 0 },
    { id: "discount", label: "Хямдрал", value: -(cart.discount_total ?? 0) },
    { id: "shipping", label: "Хүргэлт", value: cart.shipping_total },
    { id: "taxes", label: "Татвар", value: cart.tax_total },
    { id: "gift-card-amount", label: "Бэлгийн карт", value: -(cart.gift_card_total ?? 0) },
  ]

  return (
    <dl className={styles.totals} aria-live="polite" aria-busy={updating}>
      {rows.map(({ id, label, value }) =>
        value || id === "item-subtotal" ? (
          <div key={id}>
            <dt>{label}</dt>
            <dd data-testid={"cart-" + id} data-value={Math.abs(value ?? 0)}>
              {money(value ?? 0)}
            </dd>
          </div>
        ) : null
      )}
      <div className={styles.total}>
        <dt>Нийт төлөх</dt>
        <dd data-testid="cart-total" data-value={cart.total ?? 0}>
          {updating ? "Тооцоолж байна…" : money(cart.total ?? 0)}
        </dd>
      </div>
    </dl>
  )
}
