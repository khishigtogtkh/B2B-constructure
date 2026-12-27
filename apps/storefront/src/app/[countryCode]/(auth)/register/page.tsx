import { retrieveCustomer } from "@/lib/data/customer"
import { safeNext } from "@/lib/util/login"
import RegisterForm from "@/modules/account/components/login/register-form"
import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Бүртгүүлэх",
  description: "Байгууллагаа бүртгүүлж, нэхэмжлэхээр захиалаарай.",
}

export default async function RegisterPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ next?: string }>
}) {
  const [{ countryCode }, { next: nextParam }, customer] = await Promise.all([
    props.params,
    props.searchParams,
    retrieveCustomer(),
  ])
  const next = safeNext(nextParam)

  if (customer) {
    redirect(`/${countryCode}${next ?? "/account"}`)
  }

  return <RegisterForm countryCode={countryCode} next={next} />
}
