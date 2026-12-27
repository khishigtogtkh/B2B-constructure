import { safeNext } from "@/lib/util/login"
import AskLink from "@/modules/account/components/password-reset/ask-link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Нууц үгээ мартсан",
  robots: { index: false },
}

export default async function ForgotPassword(props: {
  searchParams: Promise<{ next?: string }>
}) {
  return <AskLink next={safeNext((await props.searchParams).next)} />
}
