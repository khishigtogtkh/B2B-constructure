"use server"

import {
  BuyerField,
  buyerFieldError,
  canEditField,
  cleanValue,
} from "@/lib/util/buyer"
import { storeErrorMessage } from "@/lib/util/store-error-message"
import type { ProfileField } from "@/lib/util/profile"
import type { StoreUpdateCompany } from "@/types"
import { retrieveCompany, updateCompany } from "./companies"
import { retrieveCustomer, updateCustomer } from "./customer"

export type ProfileErrors = Partial<Record<ProfileField, string>>
export type SaveProfileResult = {
  errors?: ProfileErrors
  message?: string
} | null

const COMPANY_KEYS: Partial<
  Record<ProfileField, Exclude<keyof StoreUpdateCompany, "id">>
> = {
  registration_number: "registration_number",
  company_name: "name",
  city: "city",
  address: "address",
  phone: "phone",
  company_email: "email",
}

/** Saves one line of the profile. Returns null when it worked. */
export async function saveProfile(
  input: Partial<Record<ProfileField, string>>
): Promise<SaveProfileResult> {
  const customer = await retrieveCustomer()

  if (!customer) {
    return { message: "Нэвтрэх хугацаа дууссан байна. Дахин нэвтэрнэ үү." }
  }

  try {
    const companyId = customer.employee?.company_id
    const company = companyId ? await retrieveCompany(companyId) : null
    const isAdmin = !!company && !!customer.employee?.is_admin

    const errors: ProfileErrors = {}
    const companyChanges: Omit<StoreUpdateCompany, "id"> = {}
    const customerChanges: Parameters<typeof updateCustomer>[0] = {}

    for (const [key, raw] of Object.entries(input)) {
      const field = key as ProfileField

      if (field === "company_email") {
        const email = String(raw).trim()
        if (!isAdmin) return { message: "Байгууллагын админ засна." }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          errors.company_email = "Имэйлээ зөв бичнэ үү"
        }
        companyChanges.email = email
        continue
      }

      // Their own phone follows the same rules as the company's
      const rule: BuyerField = field === "own_phone" ? "phone" : field
      const error = buyerFieldError(rule, String(raw))
      const value = cleanValue(rule, String(raw))
      if (error) errors[field] = error

      if (field === "own_phone") {
        customerChanges.phone = value
      } else if (field === "contact_name") {
        customerChanges.first_name = value
        customerChanges.last_name = ""
      } else if (!canEditField(field, customer, company)) {
        return { message: "Байгууллагын админ засна." }
      } else if (isAdmin) {
        companyChanges[COMPANY_KEYS[field]!] = value
      } else if (field === "phone") {
        customerChanges.phone = value
      }
    }

    if (Object.keys(errors).length) {
      return { errors }
    }
    if (Object.keys(customerChanges).length) {
      await updateCustomer(customerChanges)
    }
    if (company && Object.keys(companyChanges).length) {
      await updateCompany({ id: company.id, ...companyChanges })
    }
    return null
  } catch (error: any) {
    if (/регистртэй байгууллага бүртгэлтэй/.test(error?.message ?? "")) {
      return {
        errors: { registration_number: "Энэ байгууллага бүртгэлтэй байна" },
      }
    }
    console.error("Couldn't save the profile", error)
    return { message: storeErrorMessage(error?.message) }
  }
}
