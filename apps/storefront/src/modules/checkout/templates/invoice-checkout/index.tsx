"use client"

import { sizeAndUnit } from "@/lib/util/size-and-unit"
import { placeInvoiceOrder } from "@/lib/data/cart"
import {
  BUYER_FIELDS,
  BuyerErrors,
  buyerErrors,
  buyerValues,
  canEditField,
  missingFields,
} from "@/lib/util/buyer"
import { INVOICE_DUE_DAYS } from "@/lib/util/invoice"
import { convertToLocale } from "@/lib/util/money"
import BuyerFields, {
  focusFirstError,
} from "@/modules/checkout/components/buyer-fields"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "@/modules/products/components/thumbnail"
import { B2BCart, B2BCustomer, QueryCompany } from "@/types"
import { FormEvent, useState, useTransition } from "react"
import styles from "./invoice-checkout.module.css"

type InvoiceCheckoutProps = {
  cart: B2BCart
  customer: B2BCustomer
  company: QueryCompany | null
  countryCode: string
}

/**
 * Checkout on one page. Only details that aren't saved yet are asked for, so
 * from the second order on there is nothing to fill in.
 */
export default function InvoiceCheckout({
  cart,
  customer,
  company,
  countryCode,
}: InvoiceCheckoutProps) {
  const saved = buyerValues(customer, company)
  const missing = missingFields(saved)
  const editable = BUYER_FIELDS.filter((field) =>
    canEditField(field, customer, company)
  )
  const blocked = missing.filter((field) => !editable.includes(field))

  const [edits, setEdits] = useState<Partial<typeof saved>>({})
  const [errors, setErrors] = useState<BuyerErrors>({})
  const [message, setMessage] = useState<string | null>(null)
  const [isEditing, setEditing] = useState(false)
  const [hasNotes, setHasNotes] = useState(false)
  const [notes, setNotes] = useState("")
  const [isPending, startTransition] = useTransition()

  const values = {
    ...saved,
    city: saved.city || "Улаанбаатар",
    ...edits,
  }
  const fields = isEditing
    ? editable
    : missing.filter((field) => editable.includes(field))
  const isNew = !company

  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: cart.currency_code })
  const items = [...(cart.items ?? [])].sort((a, b) =>
    (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
  )
  const total = money(cart.total ?? 0)

  function changeErrors(changes: BuyerErrors) {
    setErrors((current) => ({ ...current, ...changes }))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending || blocked.length) return

    const found = buyerErrors(values, fields)
    setErrors(found)
    setMessage(null)
    if (Object.keys(found).length) {
      focusFirstError(found, fields)
      return
    }

    startTransition(async () => {
      const problem = await placeInvoiceOrder({
        countryCode,
        notes,
        buyer: values,
      }).catch((error) => {
        // A redirect to the order that was placed
        if (error?.digest?.startsWith?.("NEXT_REDIRECT")) throw error
        return {
          message:
            "Холболт тасарлаа. Интернэт холболтоо шалгаад дахин оролдоно уу.",
          errors: undefined,
        }
      })
      if (!problem) return

      if (problem.errors) {
        setErrors(problem.errors)
        focusFirstError(problem.errors, BUYER_FIELDS)
      } else {
        // The details are saved by now, only the order didn't go through
        setEditing(false)
      }
      setMessage(problem.message ?? null)
    })
  }

  const line = [saved.city, saved.address].filter(Boolean).join(", ")
  const contact = [saved.contact_name, saved.phone].filter(Boolean).join(", ")
  const canEdit = editable.some((field) => saved[field])

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className={styles.checkout}
      data-testid="invoice-checkout"
    >
      <div>
        <p className={styles.mini}>
          <span>{items.length} бараа</span>
          <span>{total}</span>
        </p>
        <h1>Захиалга баталгаажуулах</h1>
        <p className={styles.lead}>
          {blocked.length
            ? "Байгууллагын мэдээлэл дутуу байна."
            : isNew
            ? "Эдгээрийг нэг л удаа бөглөнө. Дараагийн захиалгад бэлэн байна."
            : missing.length
            ? "Дутууг нь бөглөөд захиална уу. Дараагийн захиалгад бэлэн байна."
            : "Мэдээлэл бэлэн. Шалгаад захиална уу."}
        </p>

        {fields.length > 0 && (
          <div className={styles.section} data-testid="buyer-fields">
            <BuyerFields
              fields={fields}
              values={values}
              errors={errors}
              onChange={(changes) =>
                setEdits((current) => ({ ...current, ...changes }))
              }
              onErrors={changeErrors}
            />
            {isEditing && (
              <button
                type="button"
                className={styles.link}
                onClick={() => {
                  setEditing(false)
                  setEdits({})
                  setErrors({})
                }}
              >
                Болих
              </button>
            )}
          </div>
        )}

        {!isNew && !isEditing && (
          <section className={styles.section}>
            <h2>Захиалагч</h2>
            <div className={styles.buyer} data-testid="buyer-summary">
              <div>
                <b>{saved.company_name}</b>
                {saved.registration_number && (
                  <span>Регистр {saved.registration_number}</span>
                )}
                {line && <span>{line}</span>}
                {contact && <span>{contact}</span>}
                <span>{customer.email}</span>
              </div>
              {canEdit && !blocked.length && (
                <button
                  type="button"
                  className={styles.link}
                  aria-label="Захиалагчийн мэдээллийг засах"
                  onClick={() => setEditing(true)}
                >
                  Засах
                </button>
              )}
            </div>
          </section>
        )}
        {isNew && <p className={styles.email}>Имэйл: {customer.email}</p>}

        <div className={styles.section}>
          {hasNotes ? (
            <>
              <label htmlFor="notes" className={styles.notesLabel}>
                Борлуулагчид үлдээх тэмдэглэл <small>заавал биш</small>
              </label>
              <textarea
                id="notes"
                className={styles.notes}
                rows={3}
                maxLength={1000}
                autoFocus
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </>
          ) : (
            <button
              type="button"
              className={styles.link}
              onClick={() => setHasNotes(true)}
            >
              + Борлуулагчид тэмдэглэл бичих
            </button>
          )}
        </div>
      </div>

      <aside className={styles.order} aria-label="Таны захиалга">
        <h2>Таны захиалга</h2>
        <ul className={styles.items}>
          {items.map((item) => {
            const { size, unit } = sizeAndUnit(item.variant)
            return (
              <li key={item.id}>
                <Thumbnail
                  size="square"
                  thumbnail={item.thumbnail}
                  className={styles.photo}
                />
                <div>
                  <p>{item.product_title ?? item.title}</p>
                  <span>
                    {size && size + " · "}
                    {item.quantity} {unit}
                  </span>
                </div>
                <em>{money(item.unit_price * item.quantity)}</em>
              </li>
            )
          })}
        </ul>
        <dl className={styles.sums}>
          {[
            ["Хямдрал", -(cart.discount_total ?? 0)],
            ["Хүргэлт", cart.shipping_total ?? 0],
            ["Татвар", cart.tax_total ?? 0],
          ].map(
            ([label, amount]) =>
              !!amount && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{money(Number(amount))}</dd>
                </div>
              )
          )}
          <div className={styles.total}>
            <dt>Нийт төлөх</dt>
            <dd>{total}</dd>
          </div>
        </dl>

        <div className={styles.bar}>
          {(message || blocked.length > 0) && (
            <p
              className={styles.message}
              role="alert"
              data-testid="place-order-error"
            >
              {blocked.length
                ? "Захиалахын тулд байгууллагын админ дутуу мэдээллийг бөглөнө."
                : message}
            </p>
          )}
          <button
            type="submit"
            className={styles.submit}
            disabled={isPending || blocked.length > 0}
            data-testid="submit-order-button"
          >
            {isPending ? "Захиалж байна…" : "Захиалах"}
            {!isPending && <span>{total}</span>}
          </button>
        </div>
        <p className={styles.note}>
          Захиалсны дараа нэхэмжлэхээ татаж, {INVOICE_DUE_DAYS} хоногийн дотор
          дансаар төлнө. Төлбөр баталгаажмагц бараагаа агуулахаас авна.
          Захиалснаар{" "}
          <LocalizedClientLink href="/terms">
            үйлчилгээний нөхцөлийг
          </LocalizedClientLink>{" "}
          зөвшөөрнө.
        </p>
      </aside>
    </form>
  )
}
