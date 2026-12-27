"use client"

import { requestPasswordReset } from "@/lib/data/customer"
import { emailError } from "@/lib/util/password"
import { CONNECTION_LOST, loginHref, typedEmail } from "@/lib/util/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { FormEvent, useEffect, useState, useTransition } from "react"
import { EmailField, SubmitButton, useFocusFirst } from "../login/fields"
import styles from "../login/login.module.css"

const RESEND_AFTER = 60

/** Asks for the email, then tells to look for the link there. */
export default function AskLink({ next }: { next?: string }) {
  const [email, setEmail] = useState(typedEmail.get)
  const [error, setError] = useState<string>()
  const [isSent, setSent] = useState(false)
  const [wait, setWait] = useState(0)
  const [isPending, startTransition] = useTransition()
  useFocusFirst("forgot-email")

  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  function send() {
    startTransition(async () => {
      const problem = await requestPasswordReset(email).catch(
        () => CONNECTION_LOST
      )
      setError(problem ?? undefined)
      if (!problem) {
        setSent(true)
        setWait(RESEND_AFTER)
      }
    })
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return

    const problem = emailError(email)
    setError(problem)
    if (problem) {
      document.getElementById("forgot-email")?.focus()
      return
    }
    send()
  }

  if (isSent) {
    return (
      <div className={styles.login} data-testid="reset-link-sent">
        <h1 role="status">Имэйлээ шалгана уу</h1>
        <p className={styles.lead}>
          <b>{email.trim().toLowerCase()}</b> бүртгэлтэй бол нууц үг сэргээх
          холбоос очно. Холбоос 15 минут хүчинтэй. Ирээгүй бол спам хавтсаа
          шалгаарай.
        </p>
        {error && (
          <p className={styles.message} role="alert">
            {error}
          </p>
        )}
        <div className={styles.more}>
          <button
            type="button"
            className={styles.link}
            disabled={wait > 0 || isPending}
            onClick={send}
          >
            {wait > 0 ? `Дахин илгээх (${wait} сек)` : "Дахин илгээх"}
          </button>
          <button
            type="button"
            className={styles.link}
            onClick={() => {
              setSent(false)
              setWait(0)
            }}
          >
            Имэйлээ засах
          </button>
        </div>
        <p className={styles.other}>
          <LocalizedClientLink href={loginHref(next)}>
            ‹ Нэвтрэх рүү буцах
          </LocalizedClientLink>
        </p>
      </div>
    )
  }

  return (
    <div className={styles.login}>
      <h1>Нууц үгээ мартсан уу?</h1>
      <p className={styles.lead}>
        Бүртгэлтэй имэйлээ бичнэ үү. Шинэ нууц үг үүсгэх холбоос илгээнэ.
      </p>
      <form noValidate onSubmit={handleSubmit}>
        <EmailField
          id="forgot-email"
          label="Имэйл"
          autoComplete="username"
          enterKeyHint="send"
          value={email}
          error={error}
          onChange={(value) => {
            typedEmail.set(value)
            setEmail(value)
            setError(undefined)
          }}
        />
        <SubmitButton isPending={isPending}>Холбоос авах</SubmitButton>
      </form>
      <p className={styles.other}>
        <LocalizedClientLink href={loginHref(next)}>
          ‹ Нэвтрэх рүү буцах
        </LocalizedClientLink>
      </p>
    </div>
  )
}
