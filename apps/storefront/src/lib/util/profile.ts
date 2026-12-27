import type { B2BCustomer, QueryCompany } from "@/types"
import { BuyerField, buyerValues, canEditField, cleanValue } from "./buyer"
import { CITIES } from "./cities"

/** `company_email` isn't the one to log in with, that one can't be changed. */
export type ProfileField = BuyerField | "company_email" | "own_phone"

export type ProfileLine = {
  icon:
    | "company"
    | "number"
    | "address"
    | "person"
    | "phone"
    | "email"
    | "password"
  label: string
  /** What is shown. Empty when it still has to be filled in. */
  text: string
  /** What opens for editing. Without any, the line can only be read. */
  inputs?: {
    name: ProfileField
    label: string
    value: string
    options?: string[]
    type?: "tel" | "email"
    autoComplete?: string
  }[]
}

export type ProfileLines = Record<
  "name" | "number" | "address" | "person" | "phone" | "email",
  ProfileLine
>

const personLine = (name: string, label: string): ProfileLine => ({
  icon: "person",
  label,
  text: name,
  inputs: [{ name: "contact_name", label, value: name, autoComplete: "name" }],
})

/** Lines about the person who is logged in. */
export const personLines = (customer: B2BCustomer): ProfileLine[] => [
  personLine(buyerValues(customer, null).contact_name, "Нэр"),
  {
    icon: "phone",
    label: "Утас",
    text: cleanValue("phone", customer.phone ?? ""),
    inputs: [
      {
        name: "own_phone",
        label: "Утас",
        value: cleanValue("phone", customer.phone ?? ""),
        type: "tel",
        autoComplete: "tel-national",
      },
    ],
  },
  { icon: "email", label: "Нэвтрэх имэйл", text: customer.email },
  // Never read, only replaced
  { icon: "password", label: "Нууц үг", text: "••••••••" },
]

/** Lines about the company they order for. */
export const profileLines = (
  customer: B2BCustomer,
  company: QueryCompany
): ProfileLines => {
  const saved = buyerValues(customer, company)
  const can = (field: BuyerField) => canEditField(field, customer, company)

  return {
    name: {
      icon: "company",
      label: "Байгууллагын нэр",
      text: saved.company_name,
      inputs: can("company_name")
        ? [
            {
              name: "company_name",
              label: "Байгууллагын нэр",
              value: saved.company_name,
              autoComplete: "organization",
            },
          ]
        : undefined,
    },
    number: {
      icon: "number",
      label: "Регистрийн дугаар",
      text: saved.registration_number,
      inputs: can("registration_number")
        ? [
            {
              name: "registration_number",
              label: "Регистрийн дугаар",
              value: saved.registration_number,
              autoComplete: "off",
            },
          ]
        : undefined,
    },
    address: {
      icon: "address",
      label: "Хаяг",
      text: saved.address
        ? [saved.city, saved.address].filter(Boolean).join(", ")
        : "",
      inputs: can("address")
        ? [
            {
              name: "city",
              label: "Хот, аймаг",
              value: saved.city || CITIES[0],
              // One saved earlier may be written differently.
              options:
                saved.city && !CITIES.includes(saved.city)
                  ? [saved.city, ...CITIES]
                  : CITIES,
              autoComplete: "address-level1",
            },
            {
              name: "address",
              label: "Хаяг",
              value: saved.address,
              autoComplete: "street-address",
            },
          ]
        : undefined,
    },
    person: personLine(saved.contact_name, "Холбоо барих хүн"),
    phone: {
      icon: "phone",
      label: "Утас",
      text: cleanValue("phone", saved.phone),
      inputs: can("phone")
        ? [
            {
              name: "phone",
              label: "Утас",
              value: cleanValue("phone", saved.phone),
              type: "tel",
              autoComplete: "tel-national",
            },
          ]
        : undefined,
    },
    email: {
      icon: "email",
      label: "Имэйл",
      text: company.email ?? "",
      inputs: customer.employee?.is_admin
        ? [
            {
              name: "company_email",
              label: "Имэйл",
              value: company.email ?? "",
              type: "email",
              autoComplete: "email",
            },
          ]
        : undefined,
    },
  }
}
