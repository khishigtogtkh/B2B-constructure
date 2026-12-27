import { getInvoiceDueDate } from "@/lib/util/invoice"
import { convertToLocale } from "@/lib/util/money"
import { getOrderStatus } from "@/lib/util/order-status"
import { formatStoreDate } from "@/lib/util/store-date"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import InvoiceButton from "@/modules/order/components/invoice-button"
import Thumbnail from "@/modules/products/components/thumbnail"
import { HttpTypes } from "@medusajs/types"
import styles from "./order-overview.module.css"

const COLORS = {
  orange: "#a34e08",
  blue: "#1054c6",
  green: "#147648",
  grey: "#6b7888",
}

export default function OrderOverview({
  orders,
}: {
  orders: HttpTypes.StoreOrder[]
}) {
  if (!orders.length) {
    return (
      <p className={styles.empty} data-testid="no-orders-container">
        Захиалга алга.{" "}
        <LocalizedClientLink href="/">Бараа үзэх</LocalizedClientLink>
      </p>
    )
  }

  return (
    <ul className={styles.orders}>
      {orders.map((order) => {
        const status = getOrderStatus(order)
        const items = order.items ?? []
        const names = [
          ...new Set(items.map((item) => item.product_title ?? item.title)),
        ]
        return (
          <li key={order.id}>
            <Thumbnail
              size="square"
              thumbnail={items[0]?.thumbnail}
              className={styles.photo}
            />
            <div className={styles.name}>
              <small>
                <span data-testid="order-display-id">№{order.display_id}</span>
                {" · "}
                {formatStoreDate(order.created_at)}
              </small>
              {/* Stretched over the whole line in CSS. */}
              <LocalizedClientLink
                href={`/account/orders/details/${order.id}`}
                data-testid="card-details-link"
              >
                {names.join(", ") || "Захиалга"}
              </LocalizedClientLink>
            </div>
            <div className={styles.sum}>
              <b data-testid="order-amount">
                {convertToLocale({
                  amount: order.total,
                  currency_code: order.currency_code,
                })}
              </b>
              <small style={{ color: COLORS[status.color] }}>
                {status.color === "orange"
                  ? `${formatStoreDate(
                      getInvoiceDueDate(order.created_at)
                    )} хүртэл төлнө`
                  : status.label}
              </small>
            </div>
            <div className={styles.invoice}>
              {order.status !== "canceled" && <InvoiceButton order={order} />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
