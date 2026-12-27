"use client"

import { lookUpCompanyName } from "@/lib/data/company-lookup"
import { CITIES } from "@/lib/util/cities"
import {
  BuyerErrors,
  BuyerField,
  buyerFieldError,
  BuyerValues,
  cleanValue,
} from "@/lib/util/buyer"
import { InputHTMLAttributes, useEffect, useRef, useState } from "react"
import styles from "./buyer-fields.module.css"

const COMPANY_FIELDS: BuyerField[] = [
  "registration_number",
  "company_name",
  "city",
  "address",
]

export const fieldId = (field: BuyerField) => "buyer-" + field

/** Puts the cursor in the first field with an error. */
export const focusFirstError = (errors: BuyerErrors, fields: BuyerField[]) => {
  const field = fields.find((name) => errors[name])
  if (field) document.getElementById(fieldId(field))?.focus()
}

export default function BuyerFields({
  fields,
  values,
  errors,
  onChange,
  onErrors,
  compact = false,
  registration = false,
  phoneEnterKeyHint = "go",
}: {
  /** The ones to show. */
  fields: BuyerField[]
  values: BuyerValues
  errors: BuyerErrors
  onChange: (changes: Partial<BuyerValues>) => void
  onErrors: (changes: BuyerErrors) => void
  /** Smaller, with short fields next to each other. */
  compact?: boolean
  registration?: boolean
  phoneEnterKeyHint?: "go" | "next"
}) {
  const shown = (field: BuyerField) => fields.includes(field)
  const number = cleanValue("registration_number", values.registration_number)
  const canLookUp = shown("registration_number") && shown("company_name")

  // The name the tax office has for `number`. It's null when it has none.
  const [found, setFound] = useState<{ number: string; name: string | null }>()
  const [isNameOpen, setNameOpen] = useState(!!values.company_name)
  const isLookingUp =
    canLookUp && /^\d{7}$/.test(number) && found?.number !== number
  const foundName = found?.number === number ? found.name : null

  const latest = useRef({ onChange, onErrors })
  useEffect(() => {
    latest.current = { onChange, onErrors }
  })

  useEffect(() => {
    if (!isLookingUp) return
    let current = true
    lookUpCompanyName(number)
      .catch(() => null)
      .then((name) => {
        if (!current) return
        setFound({ number, name })
        setNameOpen(!name)
        if (name) {
          latest.current.onChange({ company_name: name })
          latest.current.onErrors({ company_name: undefined })
        }
      })
    return () => {
      current = false
    }
  }, [isLookingUp, number])

  function change(field: BuyerField, value: string) {
    onChange({
      [field]: value,
      // A name that was looked up belongs to the number it was found with.
      ...(field === "registration_number" &&
        found?.name &&
        found.name === values.company_name && { company_name: "" }),
    })
    // An error goes away as soon as it's fixed, but new ones wait for blur.
    if (errors[field] && !buyerFieldError(field, value)) {
      onErrors({ [field]: undefined })
    }
  }

  function check(field: BuyerField) {
    // Passing through an empty field isn't a mistake yet.
    if (values[field].trim()) {
      onErrors({ [field]: buyerFieldError(field, values[field]) ?? undefined })
    }
  }

  const input = (
    field: BuyerField,
    label: string,
    props: InputHTMLAttributes<HTMLInputElement> = {},
    hint?: string
  ) => (
    <Field field={field} label={label} hint={hint} error={errors[field]}>
      <input
        id={fieldId(field)}
        name={field}
        className={styles.input}
        value={values[field]}
        aria-invalid={!!errors[field]}
        aria-describedby={errors[field] ? fieldId(field) + "-error" : undefined}
        maxLength={200}
        enterKeyHint={compact ? "next" : undefined}
        onChange={(e) => change(field, e.target.value)}
        onBlur={() => check(field)}
        {...props}
      />
    </Field>
  )

  const group = [
    styles.group,
    compact && styles.compact,
    registration && styles.registration,
  ].filter(Boolean).join(" ")

  // Without a lookup, the name is an ordinary field.
  const showsName =
    shown("company_name") &&
    (!canLookUp || (!isLookingUp && !!found && (isNameOpen || !foundName)))

  return (
    <>
      {COMPANY_FIELDS.some(shown) && (
        <fieldset className={group}>
          <legend>Байгууллага</legend>
          <div className={registration ? styles.identity : undefined}>
            {shown("registration_number") &&
              input(
                "registration_number",
                "Регистрийн дугаар",
                { inputMode: "numeric", autoComplete: "off", maxLength: 12 },
                "7 оронтой тоо"
              )}
            <div aria-live="polite" hidden={!isLookingUp && (!foundName || isNameOpen)}>
              {isLookingUp && (
                <p className={styles.looking}>Байгууллагын нэрийг хайж байна…</p>
              )}
              {!isLookingUp && foundName && !isNameOpen && (
                <div className={styles.found}>
                  <div>
                    <b>{values.company_name}</b>
                    <span>Регистрээр олдлоо</span>
                  </div>
                  <button type="button" onClick={() => setNameOpen(true)}>
                    Нэр засах
                  </button>
                </div>
              )}
            </div>
            {showsName &&
              input(
                "company_name",
                "Байгууллагын нэр",
                { autoComplete: "organization" },
                canLookUp && !foundName && !registration
                  ? "регистрээр олдсонгүй, өөрөө бичнэ үү"
                  : undefined
              )}
          </div>
          <div
            className={
              shown("city") && shown("address") ? styles.pair : undefined
            }
          >
            {shown("city") && (
              <Field field="city" label="Хот, аймаг" error={errors.city}>
                <select
                  id={fieldId("city")}
                  name="city"
                  className={styles.input}
                  autoComplete="address-level1"
                  value={values.city}
                  aria-invalid={!!errors.city}
                  aria-describedby={errors.city ? fieldId("city") + "-error" : undefined}
                  onChange={(e) => change("city", e.target.value)}
                >
                  {/* One saved earlier may be written differently. */}
                  {!CITIES.includes(values.city) && (
                    <option value={values.city}>
                      {values.city || "Сонгох"}
                    </option>
                  )}
                  {CITIES.map((city) => (
                    <option key={city}>{city}</option>
                  ))}
                </select>
              </Field>
            )}
            {shown("address") &&
              input(
                "address",
                "Хаяг",
                { autoComplete: "street-address" },
                "дүүрэг, хороо, байр"
              )}
          </div>
        </fieldset>
      )}
      {(shown("contact_name") || shown("phone")) && (
        <fieldset className={group}>
          <legend>Холбоо барих хүн</legend>
          <div className={compact ? styles.pair : undefined}>
            {shown("contact_name") &&
              input("contact_name", "Нэр", { autoComplete: "name" })}
            {shown("phone") &&
              input(
                "phone",
                "Утас",
                {
                  type: "tel",
                  autoComplete: "tel-national",
                  maxLength: 20,
                  enterKeyHint: compact ? phoneEnterKeyHint : undefined,
                },
                "8 оронтой тоо"
              )}
          </div>
        </fieldset>
      )}
    </>
  )
}

function Field({
  field,
  label,
  hint,
  error,
  children,
}: {
  field: BuyerField
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={fieldId(field)}>
        {label} {hint && <small>{hint}</small>}
      </label>
      {children}
      {error && (
        <p id={fieldId(field) + "-error"} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
