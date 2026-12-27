import ChoosePassword from "@/modules/account/components/password-reset/choose-password"
import { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Шинэ нууц үг",
  robots: { index: false },
  referrer: "no-referrer",
}

export default async function ResetPassword(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params

  return (
    <Suspense>
      <ChoosePassword countryCode={countryCode} />
    </Suspense>
  )
}
