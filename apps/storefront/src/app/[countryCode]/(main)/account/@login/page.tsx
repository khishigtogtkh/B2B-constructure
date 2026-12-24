import LoginTemplate from "@/modules/account/templates/login-template"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Нэвтрэх",
  description: "Байгууллагын эрхээр нэвтрэх, бүртгүүлэх.",
}

export default function Login() {
  return <LoginTemplate />
}
