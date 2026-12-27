import { getInvoiceDueDate } from "@/lib/util/invoice"
import { convertToLocale } from "@/lib/util/money"
import { getOrderStatus } from "@/lib/util/order-status"
import { formatStoreDate } from "@/lib/util/store-date"
import InvoiceButton from "@/modules/order/components/invoice-button"
import { HttpTypes } from "@medusajs/types"
import { Badge, Heading, Text } from "@medusajs/ui"

const PaymentDetails = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const status = getOrderStatus(order)
  const isWaiting =
    order.status !== "canceled" && order.payment_status !== "captured"

  return (
    <div className="flex flex-col gap-y-3" data-testid="payment-details">
      <div className="flex items-center justify-between gap-x-2">
        <Heading level="h3">Төлбөр</Heading>
        <Badge color={status.color} data-testid="order-status">
          {status.label}
        </Badge>
      </div>
      <Text className="text-ui-fg-subtle" data-testid="payment-amount">
        {isWaiting ? "Төлөх дүн" : "Дүн"}:{" "}
        {convertToLocale({
          amount: order.total,
          currency_code: order.currency_code,
        })}
      </Text>
      {isWaiting && (
        <Text className="text-ui-fg-subtle text-sm">
          {formatStoreDate(getInvoiceDueDate(order.created_at))}-ны дотор
          нэхэмжлэх дээрх дансаар төлнө үү. Гүйлгээний утга дээр INV-
          {order.display_id} гэж бичээрэй.
        </Text>
      )}
      <InvoiceButton order={order} variant="primary" className="w-full h-10" />
    </div>
  )
}

export default PaymentDetails
