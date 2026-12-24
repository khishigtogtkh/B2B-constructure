import { formatStoreDate } from "@/lib/util/store-date"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text } from "@medusajs/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
}

const OrderDetails = ({ order }: OrderDetailsProps) => {
  const createdAt = new Date(order.created_at)

  return (
    <>
      <Heading level="h3" className="mb-2">
        Дэлгэрэнгүй
      </Heading>

      <div className="text-sm text-ui-fg-subtle overflow-auto">
        <div className="flex justify-between">
          <Text>Захиалгын дугаар</Text>
          <Text>#{order.display_id}</Text>
        </div>

        <div className="flex justify-between mb-2">
          <Text>Захиалсан огноо</Text>
          <Text> {formatStoreDate(createdAt)}</Text>
        </div>

        <div className="flex justify-between">
          <Text>Авах арга</Text>
          <Text>Агуулахаас авах</Text>
        </div>
        {!!order.metadata?.notes && (
          <Text className="mt-2 whitespace-pre-line">
            Тэмдэглэл: {String(order.metadata.notes)}
          </Text>
        )}
      </div>
    </>
  )
}

export default OrderDetails
