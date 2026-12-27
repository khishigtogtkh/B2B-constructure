"use client"

import { ProfileErrors, saveProfile } from "@/lib/data/profile"
import type { ProfileLine } from "@/lib/util/profile"
import { FormEvent, useEffect, useRef, useState, useTransition } from "react"
import PasswordForm from "./password-form"
import styles from "./profile-lines.module.css"

const ICONS: Record<ProfileLine["icon"], React.ReactNode> = {
  company: (
    <path d="M4 27V6h14v21M18 13h8v14M2 27h26M8 11h2M12 11h2M8 16h2M12 16h2M8 21h2M12 21h2M22 18v0M22 22v0" />
  ),
  number: <path d="M3 6h24v18H3zM7 12h6M7 17h9M19 11h4v4h-4z" />,
  address: (
    <>
      <path d="M15 3c-5 0-9 4-9 9 0 7 9 15 9 15s9-8 9-15c0-5-4-9-9-9z" />
      <circle cx="15" cy="12" r="3.2" />
    </>
  ),
  person: (
    <>
      <circle cx="15" cy="10" r="5.5" />
      <path d="M4 27c1-6 5-9 11-9s10 3 11 9" />
    </>
  ),
  phone: <path d="M9 3h12v24H9zM13 23h4" />,
  email: <path d="M3 7h24v17H3zM3 8l12 9 12-9" />,
  password: <path d="M6 13h18v13H6zM10 13V9a5 5 0 0 1 10 0v4M15 18v3" />,
}

/** Each detail on its own line. Only the line being changed opens up. */
export default function ProfileLines({ lines }: { lines: ProfileLine[] }) {
  const [open, setOpen] = useState<string | null>(null)
  // Focus goes back to where it was once a line closes.
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const closed = useRef<string | null>(null)
  useEffect(() => {
    if (open || !closed.current) return
    buttons.current.get(closed.current)?.focus()
    closed.current = null
  }, [open])

  function close() {
    closed.current = open
    setOpen(null)
  }

  return (
    <ul className={styles.lines} data-editing={open !== null || undefined}>
      {lines.map((line) => (
        <li
          key={line.label}
          className={styles.line}
          data-open={open === line.label || undefined}
          inert={open !== null && open !== line.label}
        >
          <svg className={styles.icon} viewBox="0 0 30 30" aria-hidden>
            {ICONS[line.icon]}
          </svg>
          {open === line.label ? (
            line.icon === "password" ? (
              <PasswordForm onClose={close} />
            ) : (
              <LineForm line={line} onClose={close} />
            )
          ) : (
            <>
              <div className={styles.text}>
                <small>{line.label}</small>
                <b data-empty={!line.text || undefined}>
                  {line.text || "Бөглөөгүй"}
                </b>
              </div>
              {(line.inputs || line.icon === "password") && (
                <button
                  type="button"
                  ref={(button) => {
                    if (button) buttons.current.set(line.label, button)
                    else buttons.current.delete(line.label)
                  }}
                  className={styles.edit}
                  aria-label={`${line.label} — ${
                    line.icon === "password"
                      ? "солих"
                      : line.text
                      ? "засах"
                      : "нэмэх"
                  }`}
                  onClick={() => setOpen(line.label)}
                >
                  {line.icon === "password"
                    ? "Солих"
                    : line.text
                    ? "Засах"
                    : "Нэмэх"}
                </button>
              )}
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

function LineForm({
  line,
  onClose,
}: {
  line: ProfileLine
  onClose: () => void
}) {
  const inputs = line.inputs!
  const [values, setValues] = useState(() =>
    Object.fromEntries(inputs.map(({ name, value }) => [name, value]))
  )
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  // The text of an address is what changes, not the city before it.
  const first = inputs.findLast(({ options }) => !options)?.name

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return
    if (inputs.every(({ name, value }) => values[name].trim() === value)) {
      onClose()
      return
    }
    setMessage(null)
    startTransition(async () => {
      const problem = await saveProfile(values).catch(() => ({
        message: "Холболт тасарлаа. Дахин оролдоно уу.",
        errors: undefined,
      }))
      if (!problem) {
        // Closes together with the new text arriving, not before it
        startTransition(onClose)
        return
      }
      setErrors(problem.errors ?? {})
      setMessage(problem.message ?? null)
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
      <div className={styles.inputs} data-count={inputs.length}>
        {inputs.map(({ name, label, options, type, autoComplete }) => {
          const props = {
            id: "profile-" + name,
            name,
            autoComplete,
            value: values[name],
            "aria-invalid": !!errors[name],
            "aria-describedby": errors[name]
              ? `profile-${name}-error`
              : undefined,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
            ) => {
              setValues({ ...values, [name]: e.target.value })
              setErrors({ ...errors, [name]: undefined })
            },
          }
          return (
            <div key={name}>
              <label htmlFor={props.id}>{label}</label>
              {options ? (
                <select {...props}>
                  {options.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              ) : (
                <input
                  {...props}
                  type={type ?? "text"}
                  maxLength={200}
                  autoFocus={name === first}
                />
              )}
              {errors[name] && (
                <p id={`profile-${name}-error`} role="alert">
                  {errors[name]}
                </p>
              )}
            </div>
          )
        })}
      </div>
      {message && <p role="alert">{message}</p>}
      <div className={styles.actions}>
        <button type="submit" disabled={isPending}>
          {isPending ? "Хадгалж байна…" : "Хадгалах"}
        </button>
        <button type="button" disabled={isPending} onClick={onClose}>
          Болих
        </button>
      </div>
    </form>
  )
}
