"use client"

import { signUp, SignUpErrors, SignUpProblem } from "@/lib/data/customer"
import {
  BUYER_FIELDS,
  BuyerErrors,
  buyerErrors,
  BuyerValues,
} from "@/lib/util/buyer"
import { CITIES } from "@/lib/util/cities"
import {
  CONNECTION_LOST,
  isRedirect,
  loginHref,
  typedEmail,
  unfinishedPassword,
} from "@/lib/util/login"
import {
  emailError,
  MIN_PASSWORD_LENGTH,
  newPasswordError,
} from "@/lib/util/password"
import BuyerFields, {
  focusFirstError,
} from "@/modules/checkout/components/buyer-fields"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { FormEvent, useEffect, useState, useTransition } from "react"
import {
  EmailField,
  goToNextField,
  PasswordField,
  SubmitButton,
  useFocusFirst,
} from "./fields"
import styles from "./login.module.css"

const NO_BUYER: BuyerValues = {
  registration_number: "",
  company_name: "",
  city: CITIES[0],
  address: "",
  contact_name: "",
  phone: "",
}

const focus = (errors: SignUpErrors) => {
  if (errors.email || errors.password) {
    document
      .getElementById(errors.email ? "register-email" : "register-password")
      ?.focus()
  } else {
    focusFirstError(errors, BUYER_FIELDS)
  }
}

/** Everything an invoice needs, so there is nothing left to ask on ordering. */
export default function RegisterForm({
  countryCode,
  next,
}: {
  countryCode: string
  /** Where to go afterwards. */
  next?: string
}) {
  const [email, setEmail] = useState(typedEmail.get)
  const [password, setPassword] = useState(unfinishedPassword.get)
  const [isUnfinished] = useState(!!password)
  const [buyer, setBuyer] = useState(NO_BUYER)
  const [errors, setErrors] = useState<SignUpErrors>({})
  const [isEmailTaken, setEmailTaken] = useState(false)
  const [message, setMessage] = useState<string>()
  const [isPending, startTransition] = useTransition()

  useFocusFirst(
    "register-email",
    "register-password",
    "buyer-registration_number"
  )
  useEffect(() => unfinishedPassword.set(""), [])

  const changeErrors = (changes: SignUpErrors) =>
    setErrors((current) => ({ ...current, ...changes }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return

    const found: SignUpErrors = {
      email: emailError(email),
      password: newPasswordError(password),
      ...buyerErrors(buyer, BUYER_FIELDS),
    }
    setErrors(found)
    setMessage(undefined)
    if (Object.values(found).some(Boolean)) {
      focus(found)
      return
    }

    startTransition(async () => {
      const problem = await signUp({
        countryCode,
        next,
        email,
        password,
        buyer,
      }).catch((error): SignUpProblem => {
        if (isRedirect(error)) throw error
        return { message: CONNECTION_LOST }
      })
      setMessage(problem?.message)
      setEmailTaken(!!problem?.isEmailTaken)
      if (problem?.errors) {
        setErrors(problem.errors)
        focus(problem.errors)
      } else if (problem?.isEmailTaken) {
        focus({ email: "taken" })
      }
    })
  }

  return (
    <div className={styles.register} data-testid="register-page">
      <h1>Байгууллагаа бүртгүүлэх</h1>
      <p className={styles.lead}>
        Бүртгэлтэй юу?{" "}
        <LocalizedClientLink href={loginHref(next)}>
          Нэвтрэх
        </LocalizedClientLink>
      </p>
      <form noValidate onSubmit={handleSubmit} onKeyDown={goToNextField}>
        {isUnfinished && (
          <p className={styles.notice} role="status">
            Таны бүртгэл дутуу байна. Байгууллагаа бөглөөд дуусгана уу.
          </p>
        )}
        <div className={styles.pair}>
          <EmailField
            id="register-email"
            label="Имэйл"
            autoComplete="username"
            enterKeyHint="next"
            value={email}
            error={
              isEmailTaken ? (
                <>
                  Энэ имэйл бүртгэлтэй.{" "}
                  <LocalizedClientLink href={loginHref(next)}>
                    Нэвтрэх
                  </LocalizedClientLink>{" "}
                  эсвэл{" "}
                  <LocalizedClientLink
                    href={loginHref(next, "forgot-password")}
                  >
                    нууц үгээ сэргээх
                  </LocalizedClientLink>
                </>
              ) : (
                errors.email
              )
            }
            onChange={(value) => {
              typedEmail.set(value)
              setEmail(value)
              setEmailTaken(false)
              if (!emailError(value)) changeErrors({ email: undefined })
            }}
            onBlur={() => {
              if (email.trim()) changeErrors({ email: emailError(email) })
            }}
          />
          <PasswordField
            id="register-password"
            label="Нууц үг"
            hint={`${MIN_PASSWORD_LENGTH}-аас дээш тэмдэгт`}
            autoComplete="new-password"
            enterKeyHint="next"
            value={password}
            error={errors.password}
            onChange={(value) => {
              setPassword(value)
              if (!newPasswordError(value))
                changeErrors({ password: undefined })
            }}
            onBlur={() => {
              if (password)
                changeErrors({ password: newPasswordError(password) })
            }}
          />
        </div>
        <BuyerFields
          compact
          fields={BUYER_FIELDS}
          values={buyer}
          errors={errors}
          onChange={(changes) =>
            setBuyer((current) => ({ ...current, ...changes }))
          }
          onErrors={(changes: BuyerErrors) => changeErrors(changes)}
        />
        {message && (
          <p className={styles.message} role="alert">
            {message}
          </p>
        )}
        <SubmitButton isPending={isPending} data-testid="register-button">
          Бүртгүүлэх
        </SubmitButton>
        <p className={styles.note}>
          Бүртгүүлснээр{" "}
          <LocalizedClientLink href="/terms">
            үйлчилгээний нөхцөлийг
          </LocalizedClientLink>{" "}
          зөвшөөрнө.
        </p>
      </form>
    </div>
  )
}
