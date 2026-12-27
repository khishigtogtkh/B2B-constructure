import { retrieveCustomer } from "@/lib/data/customer"
import { loginHref } from "@/lib/util/login"
import { redirect } from "next/navigation"

/** Guests are sent to log in by the middleware, before they get here. */
export default async function AccountPageLayout({
  dashboard,
  params,
}: {
  dashboard?: React.ReactNode
  params: Promise<{ countryCode: string }>
}) {
  const customer = await retrieveCustomer().catch(() => null)

  // Their login ran out, or the password was changed on another device
  if (!customer) {
    redirect(`/${(await params).countryCode}${loginHref("/account")}`)
  }

  return <>{dashboard}</>
}
