import { CartProvider } from "@/lib/context/cart-context"
import { retrieveCart } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import CartTemplate from "@/modules/cart/templates"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Сагс",
  description: "Сагсаа харах",
}

export default async function Cart(props: {
  searchParams: Promise<{ cart_reset?: string }>
}) {
  const { cart_reset } = await props.searchParams
  const cart = await retrieveCart().catch(() => null)
  const customer = await retrieveCustomer()

  return (
    <CartProvider cart={cart}>
      <CartTemplate customer={customer} isReset={cart_reset === "1"} />
    </CartProvider>
  )
}
