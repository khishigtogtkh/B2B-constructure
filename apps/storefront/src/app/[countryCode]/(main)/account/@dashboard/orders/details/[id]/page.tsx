import { retrieveOrder } from "@/lib/data/orders"
import OrderDetailsTemplate from "@/modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  searchParams: Promise<{ page?: string }>
  params: Promise<{ id: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  return {
    title: `Захиалга #${order.display_id}`,
    description: `Захиалгаа харах`,
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  const { page } = await props.searchParams
  const back = /^[1-9]\d{0,4}$/.test(page ?? "")
    ? `/account/orders?page=${page}`
    : "/account/orders"
  return <OrderDetailsTemplate order={order} back={back} />
}
