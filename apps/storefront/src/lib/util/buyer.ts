import type { B2BCustomer, QueryCompany } from "@/types"

/** What an invoice shows about the buyer. */
export type BuyerField =
  | "registration_number"
  | "company_name"
  | "city"
  | "address"
  | "contact_name"
  | "phone"

export type BuyerValues = Record<BuyerField, string>
export type BuyerErrors = Partial<Record<BuyerField, string>>

/** In the order they are asked for. */
export const BUYER_FIELDS: BuyerField[] = [
  "registration_number",
  "company_name",
  "city",
  "address",
  "contact_name",
  "phone",
]

type Customer = Pick<
  B2BCustomer,
  "first_name" | "last_name" | "phone" | "employee"
>

/** What is saved now. An empty string is something that's missing. */
export const buyerValues = (
  customer: Customer,
  company: QueryCompany | null
): BuyerValues => ({
  registration_number: company?.registration_number?.trim() ?? "",
  company_name: company?.name?.trim() ?? "",
  city: company?.city?.trim() ?? "",
  address: company?.address?.trim() ?? "",
  contact_name: [customer.last_name, customer.first_name]
    .map((name) => name?.trim())
    .filter(Boolean)
    .join(" "),
  phone: company?.phone?.trim() || customer.phone?.trim() || "",
})

export const missingFields = (values: BuyerValues) =>
  BUYER_FIELDS.filter((field) => !values[field])

/**
 * Someone without a company registers it, so they fill in everything. Later
 * only its admin can change what belongs to the company.
 */
export const canEditField = (
  field: BuyerField,
  customer: Customer,
  company: QueryCompany | null
) => {
  if (field === "registration_number" && company?.registration_number) {
    return false
  }
  if (!company || customer.employee?.is_admin) {
    return true
  }
  // Invoices show the company's phone, their own is only used without one.
  return field === "contact_name" || (field === "phone" && !company.phone)
}

/** Without spaces, and without the country code people may paste. */
export const cleanValue = (field: BuyerField, value: string) => {
  if (field === "registration_number") {
    return value.replace(/\s/g, "")
  }
  if (field === "phone") {
    return value.replace(/[\s-]/g, "").replace(/^\+?976(?=\d{8}$)/, "")
  }
  return value.trim()
}

const EMPTY: Record<BuyerField, string> = {
  registration_number: "Регистрийн дугаараа бичнэ үү",
  company_name: "Байгууллагын нэрээ бичнэ үү",
  city: "Хот, аймгаа сонгоно уу",
  address: "Хаягаа бичнэ үү",
  contact_name: "Нэрээ бичнэ үү",
  phone: "Утасны дугаараа бичнэ үү",
}

/** The error to show under a field, or null when it's fine. */
export const buyerFieldError = (field: BuyerField, value: string) => {
  const cleaned = cleanValue(field, value)

  if (!cleaned) {
    return EMPTY[field]
  }
  if (field === "registration_number" && !/^\d{7}$/.test(cleaned)) {
    return "Регистрийн дугаарыг 7 оронтой тоогоор бичнэ үү"
  }
  if (field === "phone" && !/^\d{8}$/.test(cleaned)) {
    return "Утасны дугаарыг 8 оронтой тоогоор бичнэ үү"
  }
  return null
}

export const buyerErrors = (values: BuyerValues, fields: BuyerField[]) => {
  const errors: BuyerErrors = {}
  for (const field of fields) {
    const error = buyerFieldError(field, values[field])
    if (error) errors[field] = error
  }
  return errors
}
