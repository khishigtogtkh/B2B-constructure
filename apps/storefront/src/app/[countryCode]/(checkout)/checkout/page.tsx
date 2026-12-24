import { retrieveCart } from "@/lib/data/cart"
import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import InvoiceCheckout from "@/modules/checkout/templates/invoice-checkout"
import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Захиалга баталгаажуулах",
}

export default async function Checkout(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const [cart, customer] = await Promise.all([
    retrieveCart(),
    retrieveCustomer(),
  ])

  if (!cart?.items?.length) {
    redirect(`/${countryCode}/cart`)
  }

  if (!customer) {
    redirect(`/${countryCode}/account?return_to=cart`)
  }

  const companyId = customer.employee?.company_id
  const company = companyId ? await retrieveCompany(companyId) : null

  return (
    <InvoiceCheckout
      cart={cart}
      customer={customer}
      company={company}
      countryCode={countryCode}
    />
  )
}
