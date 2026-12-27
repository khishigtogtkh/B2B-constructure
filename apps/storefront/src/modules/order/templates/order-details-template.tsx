import { productHref } from "@/lib/util/catalog-variant"
import OrderBadge from "@/modules/order/components/order-badge"
import StoreIcon from "@/modules/common/icons/store-icon"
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
  back,
}: {
  back: string
  order: HttpTypes.StoreOrder
}) {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: order.currency_code })
  const status = getOrderStatus(order)
  const items = order.items ?? []
  const canceled = order.status === "canceled"
  const delivered = order.fulfillment_status === "delivered"
  const paid = order.payment_status === "captured"
  const isWaiting = !canceled && !paid && !delivered
  const steps = ["Захиалсан", "Төлбөр баталгаажсан", "Бараа олгосон"]
  const completed = delivered ? 3 : paid ? 2 : 1

  return (
    <div className={styles.order} data-testid="order-details">
      <LocalizedClientLink href={back} className={styles.back} data-testid="back-to-overview-button">
        <StoreIcon name="left" size={16} /> Захиалгын түүх
      </LocalizedClientLink>
      <header className={styles.heading}>
        <div>
          <h1 className="store-heading">Захиалга №{order.display_id}</h1>
          <span>{formatStoreDate(order.created_at)}</span>
        </div>
        <OrderBadge status={status} />
      </header>
      {!canceled && (
        <ol className={"store-panel " + styles.steps} aria-label="Захиалгын явц">
          {steps.map((label, index) => (
            <li key={label} data-done={index < completed} aria-current={index === completed - 1 ? "step" : undefined}>
              <span>
                {index < completed ? <StoreIcon name="check" size={17} /> : index + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      )}
      <div className={styles.columns}>
        <section className={"store-panel " + styles.items}>
          <h2>Захиалсан бараа</h2>
          <ul>
            {items.map((item) => {
              const { size, unit } = sizeAndUnit(item.variant)
              const note = item.metadata?.note
              const name = item.product_title || item.title
              const handle = item.product_handle
              return (
                <li key={item.id}>
                  <Thumbnail size="square" thumbnail={item.thumbnail} className={styles.photo} />
                  <div>
                    <b data-testid="product-name">
                      {handle ? (
                        <LocalizedClientLink href={productHref(handle, item.variant?.id)}>
                          {name}
                        </LocalizedClientLink>
                      ) : name}
                    </b>
                    {size && <small>{size}</small>}
                    <small>
                      <span data-testid="product-quantity">{item.quantity}</span>{" "}
                      {unit || "ш"} × {money(item.unit_price)}
                    </small>
                    {typeof note === "string" && note && <small>Тэмдэглэл · {note}</small>}
                  </div>
                  <strong>{money(item.unit_price * item.quantity)}</strong>
                </li>
              )
            })}
          </ul>
        </section>
        <aside className={"store-panel " + styles.summary}>
          <h2>Төлбөрийн мэдээлэл</h2>
          <dl>
            <div>
              <dt>Барааны дүн</dt>
              <dd>{money(items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0))}</dd>
            </div>
            {!!order.discount_total && (
              <div><dt>Хямдрал</dt><dd>−{money(order.discount_total)}</dd></div>
            )}
            {!!order.shipping_total && (
              <div><dt>Хүргэлт</dt><dd>{money(order.shipping_total)}</dd></div>
            )}
            {!!order.tax_total && (
              <div><dt>Татвар</dt><dd>{money(order.tax_total)}</dd></div>
            )}
            <div className={styles.total}>
              <dt>{isWaiting ? "Нийт төлөх" : "Нийт дүн"}</dt>
              <dd data-testid="payment-amount">{money(order.total)}</dd>
            </div>
          </dl>
          {isWaiting && (
            <div className={styles.instructions}>
              <strong>Төлөх хугацаа · {formatStoreDate(getInvoiceDueDate(order.created_at))}</strong>
              <p>Нэхэмжлэх дээрх дансанд шилжүүлэхдээ гүйлгээний утгад <b>INV-{order.display_id}</b> гэж бичнэ үү.</p>
            </div>
          )}
          {!canceled && (
            <>
              <InvoiceButton order={order} variant="primary" />
              {!delivered && (
                <p className={styles.pickup}>
                  <StoreIcon name="box" size={18} />
                  {isWaiting
                    ? "Төлбөр баталгаажсаны дараа бараагаа агуулахаас авна."
                    : "Төлбөр баталгаажсан. Барааг агуулахаас олгохоор бэлтгэж байна."}
                </p>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
