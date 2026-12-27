import { retrieveCustomer } from "@/lib/data/customer"
import { safeNext } from "@/lib/util/login"
import LoginForm from "@/modules/account/components/login/login-form"
import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Нэвтрэх",
  description: "Байгууллагын эрхээр нэвтрэх.",
}

export default async function LoginPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ next?: string; reset?: string }>
}) {
  const [{ countryCode }, { next: nextParam, reset }, customer] =
    await Promise.all([props.params, props.searchParams, retrieveCustomer()])
  const next = safeNext(nextParam)

  if (customer) {
    redirect(`/${countryCode}${next ?? "/account"}`)
  }

  return (
    <LoginForm
      countryCode={countryCode}
      next={next}
      notice={
        reset === "1"
          ? "Нууц үг солигдлоо. Шинэ нууц үгээрээ нэвтэрнэ үү."
          : undefined
      }
    />
  )
}
