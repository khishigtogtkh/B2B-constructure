"use client"

import {
  InputHTMLAttributes,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useState,
} from "react"
import styles from "./login.module.css"

type FieldProps = {
  id: string
  label: string
  hint?: string
  error?: ReactNode
  /** A link that belongs to the field, shown across from its label. */
  action?: ReactNode
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
} & Pick<InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "enterKeyHint">

/**
 * Puts the cursor in the first of these fields that's still empty. Not where
 * a keyboard would slide over the page, before anybody has seen it.
 */
export function useFocusFirst(...ids: string[]) {
  const fields = ids.join(" ")

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return

    const inputs = fields
      .split(" ")
      .map((id) => document.getElementById(id) as HTMLInputElement | null)
    ;(inputs.find((input) => input && !input.value) ?? inputs[0])?.focus()
  }, [fields])
}

/** On a phone the "next" key goes to the next field, instead of sending. */
export function goToNextField(e: KeyboardEvent<HTMLFormElement>) {
  if (
    e.key !== "Enter" ||
    !(e.target instanceof HTMLInputElement) ||
    e.target.enterKeyHint !== "next" ||
    !window.matchMedia("(pointer: coarse)").matches
  ) {
    return
  }

  const fields = [
    ...e.currentTarget.querySelectorAll<HTMLElement>("input, select"),
  ]
  e.preventDefault()
  fields[fields.indexOf(e.target) + 1]?.focus()
}

export function EmailField(props: FieldProps) {
  return (
    <Field {...props}>
      <Input {...props} name="email" type="email" />
    </Field>
  )
}

export function PasswordField({ name = "password", ...props }: FieldProps & { name?: string }) {
  const [isShown, setShown] = useState(false)
  const [isCapsLock, setCapsLock] = useState(false)

  return (
    <Field
      {...props}
      warning={isCapsLock ? "Caps Lock асаалттай байна" : undefined}
    >
      <div
        className={styles.password}
        // Filling in by the browser sends events that know nothing about keys
        onKeyDown={(e) => setCapsLock(!!e.getModifierState?.("CapsLock"))}
        onKeyUp={(e) => setCapsLock(!!e.getModifierState?.("CapsLock"))}
        onBlur={() => setCapsLock(false)}
      >
        <Input
          {...props}
          name={name}
          type={isShown ? "text" : "password"}
        />
        <button
          type="button"
          aria-pressed={isShown}
          aria-label={`${props.label} ${isShown ? "нуух" : "харуулах"}`}
          onClick={() => setShown(!isShown)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {isShown && <path d="M4 20 20 4" />}
          </svg>
        </button>
      </div>
    </Field>
  )
}

function Input({
  id,
  name,
  error,
  autoComplete,
  enterKeyHint,
  value,
  onChange,
  onBlur,
  type,
}: FieldProps & { type: string; name: string }) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      className={styles.input}
      autoComplete={autoComplete}
      enterKeyHint={enterKeyHint}
      autoCapitalize="none"
      spellCheck={false}
      maxLength={254}
      value={value}
      aria-invalid={!!error}
      aria-describedby={error ? id + "-error" : undefined}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  )
}

function Field({
  id,
  label,
  hint,
  error,
  action,
  warning,
  children,
}: FieldProps & { warning?: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label} {hint && <small>{hint}</small>}
      </label>
      {children}
      {warning && (
        <p className={styles.warning} role="status">
          {warning}
        </p>
      )}
      {error && (
        <p id={id + "-error"} className={styles.error} role="alert">
          {error}
        </p>
      )}
      {/* After the field, so Tab goes from the email to the password */}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}

export function SubmitButton({
  isPending,
  children,
  ...props
}: {
  isPending: boolean
  children: ReactNode
  "data-testid"?: string
}) {
  return (
    <button
      type="submit"
      className={styles.submit}
      disabled={isPending}
      {...props}
    >
      {isPending ? "Түр хүлээнэ үү…" : children}
    </button>
  )
}
