"use client"

import { changePassword, ChangePasswordProblem } from "@/lib/data/customer"
import { MIN_PASSWORD_LENGTH, newPasswordError } from "@/lib/util/password"
import { CONNECTION_LOST } from "@/lib/util/login"
import { toast } from "@medusajs/ui"
import { FormEvent, useState, useTransition } from "react"
import styles from "./profile-lines.module.css"

const INPUTS = [
  {
    name: "current",
    label: "Одоогийн нууц үг",
    autoComplete: "current-password",
  },
  {
    name: "next",
    label: `Шинэ нууц үг (${MIN_PASSWORD_LENGTH}-аас дээш тэмдэгт)`,
    autoComplete: "new-password",
  },
] as const

/** Replaces the password, which takes knowing the current one. */
export default function PasswordForm({ onClose }: { onClose: () => void }) {
  const [values, setValues] = useState({ current: "", next: "" })
  const [errors, setErrors] = useState<
    NonNullable<NonNullable<ChangePasswordProblem>["errors"]>
  >({})
  const [message, setMessage] = useState<string>()
  const [isShown, setShown] = useState(false)
  const [isPending, startTransition] = useTransition()

  function show(found: typeof errors) {
    setErrors(found)
    const name = INPUTS.find(({ name }) => found[name])?.name
    if (name) document.getElementById("password-" + name)?.focus()
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return

    const found = {
      current: values.current ? undefined : "Одоогийн нууц үгээ бичнэ үү",
      next: newPasswordError(values.next),
    }
    setMessage(undefined)
    show(found)
    if (found.current || found.next) return

    startTransition(async () => {
      const problem = await changePassword(values.current, values.next).catch(
        () => ({ message: CONNECTION_LOST, errors: undefined })
      )
      if (!problem) {
        toast.success("Нууц үг солигдлоо", {
          description: "Бусад төхөөрөмж дээр дахин нэвтэрнэ.",
        })
        startTransition(onClose)
        return
      }
      show(problem.errors ?? {})
      setMessage(problem.message)
    })
  }

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !isPending) onClose()
      }}
    >
      <div className={styles.inputs} data-count="password">
        {INPUTS.map(({ name, label, autoComplete }) => (
          <div key={name}>
            <label htmlFor={"password-" + name}>{label}</label>
            <input
              id={"password-" + name}
              name={name}
              type={isShown ? "text" : "password"}
              autoComplete={autoComplete}
              autoFocus={name === "current"}
              value={values[name]}
              aria-invalid={!!errors[name]}
              aria-describedby={
                errors[name] ? `password-${name}-error` : undefined
              }
              onChange={(e) => {
                setValues({ ...values, [name]: e.target.value })
                setErrors({ ...errors, [name]: undefined })
              }}
            />
            {errors[name] && (
              <p id={`password-${name}-error`} role="alert">
                {errors[name]}
              </p>
            )}
          </div>
        ))}
      </div>
      {message && <p role="alert">{message}</p>}
      <div className={styles.actions}>
        <button type="submit" disabled={isPending}>
          {isPending ? "Хадгалж байна…" : "Солих"}
        </button>
        <button type="button" disabled={isPending} onClick={onClose}>
          Болих
        </button>
        <button
          type="button"
          aria-pressed={isShown}
          onClick={() => setShown(!isShown)}
        >
          {isShown ? "Нууц үг нуух" : "Нууц үг харах"}
        </button>
      </div>
    </form>
  )
}
