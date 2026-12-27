import EmptyState from "@/modules/common/components/empty-state"
import { getInvoiceDueDate } from "@/lib/util/invoice"
import { convertToLocale } from "@/lib/util/money"
import { getOrderStatus } from "@/lib/util/order-status"
import { formatStoreDate } from "@/lib/util/store-date"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import InvoiceButton from "@/modules/order/components/invoice-button"
import Thumbnail from "@/modules/products/components/thumbnail"
import { HttpTypes } from "@medusajs/types"
import StoreIcon from "@/modules/common/icons/store-icon"
import OrderBadge from "@/modules/order/components/order-badge"
import styles from "./order-overview.module.css"

export default function OrderOverview({
  orders, page = 1,
}: {
  orders: HttpTypes.StoreOrder[]
  page?: number
}) {
  if (!orders.length) {
    return (
      <EmptyState testId="no-orders-container"
        title={page > 1 ? "Энэ хуудсанд захиалга алга" : "Та одоогоор захиалга хийгээгүй байна"}
        description={page > 1 ? undefined : "Захиалга хийсний дараа төлөв болон нэхэмжлэхээ эндээс харна."}
      >
        <LocalizedClientLink className="store-button" href={page > 1 ? "/account/orders" : "/categories"}>
          {page > 1 ? "Эхний хуудас руу буцах" : "Бараа үзэх"}
        </LocalizedClientLink>
      </EmptyState>
    )
  }

  return (
    <ul className={styles.orders}>
      {orders.map((order) => {
        const status = getOrderStatus(order)
        const items = order.items ?? []
        const first = items[0]
        const quantity = items.reduce((sum, item) => sum + item.quantity, 0)
        const href = `/account/orders/details/${order.id}` + (page > 1 ? "?page=" + page : "")
        return (
          <li className="store-panel" key={order.id}>
            <div className={styles.heading}>
              <LocalizedClientLink href={href} data-testid="order-display-id">
                Захиалга №{order.display_id}
              </LocalizedClientLink>
              <span>{formatStoreDate(order.created_at)}</span>
              <OrderBadge status={status} />
            </div>
            <div className={styles.body}>
              <Thumbnail size="square" thumbnail={first?.thumbnail} className={styles.photo} />
              <div className={styles.description}>
                <LocalizedClientLink href={href}>
                  {first?.product_title || first?.title || "Захиалга"}
                </LocalizedClientLink>
                <span>{items.length} төрөл · {quantity} бараа</span>
              </div>
              <strong data-testid="order-amount">
                {convertToLocale({ amount: order.total, currency_code: order.currency_code })}
              </strong>
            </div>
            <div className={styles.actions}>
              {status.color === "orange" && (
                <small>Төлөх хугацаа · {formatStoreDate(getInvoiceDueDate(order.created_at))}</small>
              )}
              {order.status !== "canceled" && <InvoiceButton order={order} />}
              <LocalizedClientLink href={href} data-testid="card-details-link">
                Дэлгэрэнгүй <StoreIcon name="right" size={15} />
              </LocalizedClientLink>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
