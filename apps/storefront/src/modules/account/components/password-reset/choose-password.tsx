"use client"

import { resetPassword } from "@/lib/data/customer"
import { MIN_PASSWORD_LENGTH, newPasswordError } from "@/lib/util/password"
import { CONNECTION_LOST, typedEmail } from "@/lib/util/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useRouter } from "next/navigation"
import {
  FormEvent,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react"
import { PasswordField, SubmitButton, useFocusFirst } from "../login/fields"
import styles from "../login/login.module.css"

/** The backend checks the token, this only reads whose it is. */
const readToken = (hash: string) => {
  const token = new URLSearchParams(hash.slice(1)).get("token") ?? ""

  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const { entity_id, exp } = JSON.parse(atob(payload))
    return { token, email: String(entity_id), isOver: exp * 1000 < Date.now() }
  } catch {
    return null
  }
}

const onHashChange = (callback: () => void) => {
  window.addEventListener("hashchange", callback)
  return () => window.removeEventListener("hashchange", callback)
}

/** Opened from the emailed link, which has the token after its #. */
export default function ChoosePassword({
  countryCode,
}: {
  countryCode: string
}) {
  const hash = useSyncExternalStore(
    onHashChange,
    () => window.location.hash,
    () => null
  )
  const link = useMemo(() => (hash === null ? null : readToken(hash)), [hash])
  const router = useRouter()

  const [password, setPassword] = useState("")
  const [error, setError] = useState<string>()
  const [message, setMessage] = useState<string>()
  const [expired, setExpired] = useState<string>()
  const [isPending, startTransition] = useTransition()

  useFocusFirst(hash === null ? "" : "new-password")

  // The server doesn't get to see what's after the #
  if (hash === null) {
    return <div className={styles.login} />
  }

  if (!link || link.isOver || expired === link.token) {
    return (
      <div className={styles.login} data-testid="reset-link-expired">
        <h1>Холбоос хүчингүй болсон</h1>
        <p className={styles.lead}>
          Холбоос 15 минут хүчинтэй, нэг удаа ажиллана. Шинийг аваад хамгийн
          сүүлд ирсэн имэйлээ нээнэ үү.
        </p>
        <LocalizedClientLink href="/forgot-password" className={styles.submit}>
          Шинэ холбоос авах
        </LocalizedClientLink>
      </div>
    )
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending || !link) return

    const problem = newPasswordError(password)
    setError(problem)
    setMessage(undefined)
    if (problem) {
      document.getElementById("new-password")?.focus()
      return
    }

    startTransition(async () => {
      const problem = await resetPassword(link.token, password).catch(() => ({
        message: CONNECTION_LOST,
        error: undefined,
        isExpired: false,
      }))

      if (!problem) {
        typedEmail.set(link.email)
        router.replace(`/${countryCode}/login?reset=1`)
        return
      }
      if (problem.isExpired) setExpired(link.token)
      setError(problem.error)
      setMessage(problem.message)
    })
  }

  return (
    <div className={styles.login}>
      <h1>Шинэ нууц үг</h1>
      <p className={styles.lead}>
        <b>{link.email}</b>
      </p>
      <form noValidate onSubmit={handleSubmit}>
        {/* Tells password managers whose password this is */}
        <input
          type="email"
          name="email"
          autoComplete="username"
          value={link.email}
          readOnly
          hidden
        />
        <PasswordField
          id="new-password"
          label="Шинэ нууц үг"
          hint={`${MIN_PASSWORD_LENGTH}-аас дээш тэмдэгт`}
          autoComplete="new-password"
          enterKeyHint="go"
          value={password}
          error={error}
          onChange={(value) => {
            setPassword(value)
            if (!newPasswordError(value)) setError(undefined)
          }}
        />
        {message && (
          <p className={styles.message} role="alert">
            {message}
          </p>
        )}
        <SubmitButton isPending={isPending}>Нууц үг солих</SubmitButton>
      </form>
    </div>
  )
}
