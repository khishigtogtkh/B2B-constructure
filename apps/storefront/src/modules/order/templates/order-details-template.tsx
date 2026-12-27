import { sizeAndUnit } from "@/lib/util/size-and-unit"
import { getInvoiceDueDate } from "@/lib/util/invoice"
import { convertToLocale } from "@/lib/util/money"
import { getOrderStatus } from "@/lib/util/order-status"
import { formatStoreDate } from "@/lib/util/store-date"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import InvoiceButton from "@/modules/order/components/invoice-button"
import Thumbnail from "@/modules/products/components/thumbnail"
import { HttpTypes } from "@medusajs/types"
import styles from "./order-details.module.css"

export default function OrderDetailsTemplate({
  order,
}: {
  order: HttpTypes.StoreOrder
}) {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: order.currency_code })
  const status = getOrderStatus(order)
  const isWaiting =
    order.status !== "canceled" && order.payment_status !== "captured"

  return (
    <div className={styles.order} data-testid="order-details">
      <LocalizedClientLink
        href="/account/orders"
        className={styles.back}
        data-testid="back-to-overview-button"
      >
        ← Захиалга
      </LocalizedClientLink>
      <h1>
        Захиалга №{order.display_id}{" "}
        <small>{formatStoreDate(order.created_at)}</small>
      </h1>
      <div className={styles.columns}>
        <ul>
          {order.items?.map((item) => {
            const { size, unit } = sizeAndUnit(item.variant)
            return (
              <li key={item.id}>
                <Thumbnail
                  size="square"
                  thumbnail={item.thumbnail}
                  className={styles.photo}
                />
                <div>
                  <b data-testid="product-name">
                    {item.product_title ?? item.title}
                  </b>
                  <small>
                    {size && size + " · "}
                    <span data-testid="product-quantity">
                      {item.quantity}
                    </span>{" "}
                    {unit}
                  </small>
                </div>
                <b>{money(item.unit_price * item.quantity)}</b>
              </li>
            )
          })}
        </ul>
        <section>
          <small>{isWaiting ? "Төлөх дүн" : "Дүн"}</small>
          <strong data-testid="payment-amount">{money(order.total)}</strong>
          {!!order.discount_total && (
            <p>Хямдрал {money(order.discount_total)} хасагдсан.</p>
          )}
          <p data-status={status.color} data-testid="order-status">
            {status.label}
          </p>
          {isWaiting && (
            <p>
              {formatStoreDate(getInvoiceDueDate(order.created_at))}-ны дотор
              нэхэмжлэх дээрх дансаар төлнө үү. Гүйлгээний утга дээр INV-
              {order.display_id} гэж бичээрэй.
            </p>
          )}
          {order.status !== "canceled" && (
            <InvoiceButton
              order={order}
              variant="primary"
              className={styles.invoice}
            />
          )}
        </section>
      </div>
    </div>
  )
}
