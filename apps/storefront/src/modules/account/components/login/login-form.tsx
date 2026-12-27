"use client"

import { logIn, LoginProblem } from "@/lib/data/customer"
import {
  CONNECTION_LOST,
  isRedirect,
  loginHref,
  typedEmail,
  unfinishedPassword,
} from "@/lib/util/login"
import { emailError } from "@/lib/util/password"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useRouter } from "next/navigation"
import { FormEvent, useState, useTransition } from "react"
import {
  EmailField,
  goToNextField,
  PasswordField,
  SubmitButton,
  useFocusFirst,
} from "./fields"
import styles from "./login.module.css"

export default function LoginForm({
  countryCode,
  next,
  notice,
}: {
  countryCode: string
  /** Where to go afterwards. */
  next?: string
  /** Good news to start with, such as a changed password. */
  notice?: string
}) {
  const router = useRouter()
  const [email, setEmail] = useState(typedEmail.get)
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  )
  const [message, setMessage] = useState<string>()
  const [isPending, startTransition] = useTransition()
  useFocusFirst("login-email", "login-password")

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return

    const found = {
      email: emailError(email),
      password: password ? undefined : "Нууц үгээ бичнэ үү",
    }
    setErrors(found)
    setMessage(undefined)
    if (found.email || found.password) {
      document
        .getElementById(found.email ? "login-email" : "login-password")
        ?.focus()
      return
    }

    startTransition(async () => {
      const problem = await logIn({
        countryCode,
        next,
        email,
        password,
      }).catch((error): LoginProblem => {
        if (isRedirect(error)) throw error
        return { message: CONNECTION_LOST }
      })

      if (problem?.isUnfinished) {
        unfinishedPassword.set(password)
        router.push(`/${countryCode}${loginHref(next, "register")}`)
        return
      }
      if (problem?.isWrong) {
        setErrors({ password: "Имэйл эсвэл нууц үг буруу байна" })
        document.getElementById("login-password")?.focus()
      }
      setMessage(problem?.message)
    })
  }

  return (
    <div className={styles.login} data-testid="login-page">
      <h1>Нэвтрэх</h1>
      {next === "/checkout" && (
        <p className={styles.lead}>
          Нэвтэрмэгц захиалга тань үргэлжилнэ. Сагс хэвээр байгаа.
        </p>
      )}
      <form noValidate onSubmit={handleSubmit} onKeyDown={goToNextField}>
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        <EmailField
          id="login-email"
          label="Имэйл"
          autoComplete="username"
          enterKeyHint="next"
          value={email}
          error={errors.email}
          onChange={(value) => {
            typedEmail.set(value)
            setEmail(value)
            setErrors({})
          }}
        />
        <PasswordField
          id="login-password"
          label="Нууц үг"
          autoComplete="current-password"
          enterKeyHint="go"
          value={password}
          error={errors.password}
          action={
            <LocalizedClientLink href={loginHref(next, "forgot-password")}>
              Нууц үгээ мартсан?
            </LocalizedClientLink>
          }
          onChange={(value) => {
            setPassword(value)
            setErrors({ ...errors, password: undefined })
          }}
        />
        {message && (
          <p className={styles.message} role="alert">
            {message}
          </p>
        )}
        <SubmitButton isPending={isPending} data-testid="sign-in-button">
          Нэвтрэх
        </SubmitButton>
      </form>
      <p className={styles.other}>
        Бүртгэлгүй юу?{" "}
        <LocalizedClientLink href={loginHref(next, "register")}>
          Бүртгүүлэх
        </LocalizedClientLink>
      </p>
    </div>
  )
}
