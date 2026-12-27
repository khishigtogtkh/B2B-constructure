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
import { FormEvent, useEffect, useRef, useState, useTransition } from "react"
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

type RegisterErrors = SignUpErrors & { confirmation?: string }

function confirmationError(password: string, confirmation: string) {
  if (!confirmation) return "Нууц үгээ давтан бичнэ үү"
  if (password !== confirmation) return "Нууц үг таарахгүй байна"
}

function focus(errors: RegisterErrors) {
  if (BUYER_FIELDS.some((field) => errors[field])) {
    focusFirstError(errors, BUYER_FIELDS)
    return
  }
  const field = (["email", "password", "confirmation"] as const).find(
    (key) => errors[key]
  )
  if (field) document.getElementById("register-" + field)?.focus()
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
  const [confirmation, setConfirmation] = useState("")
  const [isUnfinished] = useState(!!password)
  const [buyer, setBuyer] = useState(NO_BUYER)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [isEmailTaken, setEmailTaken] = useState(false)
  const [message, setMessage] = useState<string>()
  const [isPending, startTransition] = useTransition()

  const [accountStep, setAccountStep] = useState(false)
  const nextButton = useRef<HTMLButtonElement>(null)

  function showErrors(found: RegisterErrors) {
    setErrors(found)
    setAccountStep(!BUYER_FIELDS.some((field) => found[field]))
    requestAnimationFrame(() => focus(found))
  }

  useFocusFirst("buyer-registration_number")
  useEffect(() => unfinishedPassword.set(""), [])

  const changeErrors = (changes: RegisterErrors) =>
    setErrors((current) => ({ ...current, ...changes }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return

    setMessage(undefined)
    const companyErrors = buyerErrors(buyer, BUYER_FIELDS)
    // The compact layout shows one section at a time.
    if (nextButton.current?.offsetWidth) {
      if (Object.values(companyErrors).some(Boolean)) {
        showErrors(companyErrors)
        return
      }
      setAccountStep(true)
      requestAnimationFrame(() => document.getElementById("register-email")?.focus())
      return
    }

    const found: RegisterErrors = {
      email: emailError(email),
      password: newPasswordError(password),
      confirmation: confirmationError(password, confirmation),
      ...companyErrors,
    }
    if (Object.values(found).some(Boolean)) {
      showErrors(found)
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
        showErrors(problem.errors)
      } else if (problem?.isEmailTaken) {
        focus({ email: "taken" })
      }
    })
  }

  return (
    <div className={styles.register} data-testid="register-page">
      <h1>Байгууллагаа бүртгүүлэх</h1>
      <form
        noValidate
        data-step={accountStep ? "account" : "company"}
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (
            nextButton.current?.offsetWidth &&
            event.target instanceof HTMLInputElement &&
            event.target.id === "buyer-phone"
          ) return
          goToNextField(event)
        }}
      >
        <div className={styles.company}>
          {isUnfinished && (
            <p className={styles.notice} role="status">
              Таны бүртгэл дутуу байна. Байгууллагаа бөглөөд дуусгана уу.
            </p>
          )}
          <BuyerFields
            compact
            registration
            phoneEnterKeyHint="next"
            fields={BUYER_FIELDS}
            values={buyer}
            errors={errors}
            onChange={(changes) =>
              setBuyer((current) => ({ ...current, ...changes }))
            }
            onErrors={(changes: BuyerErrors) => changeErrors(changes)}
          />
          <button type="submit" ref={nextButton} className={styles.submit}>
            Үргэлжлүүлэх
          </button>
        </div>
        <div className={styles.credentials}>
          <button
            type="button"
            className={styles.previous}
            disabled={isPending}
            onClick={() => setAccountStep(false)}
          >
            ← Байгууллагын мэдээлэл
          </button>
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
        </div>
        <div className={styles.pair}>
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
              changeErrors({
                password: errors.password && newPasswordError(value),
                confirmation: confirmation || errors.confirmation
                  ? confirmationError(value, confirmation)
                  : undefined,
              })
            }}
            onBlur={() => {
              if (password)
                changeErrors({ password: newPasswordError(password) })
            }}
          />
          <PasswordField
            id="register-confirmation"
            name="confirm_password"
            label="Нууц үг давтах"
            autoComplete="new-password"
            enterKeyHint="go"
            value={confirmation}
            error={errors.confirmation}
            onChange={(value) => {
              setConfirmation(value)
              if (errors.confirmation) {
                changeErrors({ confirmation: confirmationError(password, value) })
              }
            }}
            onBlur={() =>
              changeErrors({ confirmation: confirmationError(password, confirmation) })
            }
          />
        </div>
        {message && (
          <p className={styles.message} role="alert">
            {message}
          </p>
        )}
        <div className={styles.finish}>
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
        </div>
      </form>
      <p className={styles.other}>
        Бүртгэлтэй юу?{" "}
        <LocalizedClientLink href={loginHref(next)}>
          Нэвтрэх
        </LocalizedClientLink>
      </p>
    </div>
  )
}
