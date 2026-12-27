"use server"

import {
  BUYER_FIELDS,
  BuyerErrors,
  buyerErrors,
  BuyerValues,
  buyerValues,
  canEditField,
  cleanValue,
  missingFields,
} from "@/lib/util/buyer"
import { storeErrorMessage } from "@/lib/util/store-error-message"
import { createCompany, retrieveCompany, updateCompany } from "./companies"
import { retrieveCustomer, updateCustomer } from "./customer"

export type SaveBuyerResult = { errors?: BuyerErrors; message?: string } | null

/**
 * Saves what the buyer filled in, and only what differs from what is saved
 * already. Returns null once everything an order needs is there.
 */
export async function saveBuyer(input: BuyerValues): Promise<SaveBuyerResult> {
  const customer = await retrieveCustomer()

  if (!customer) {
    return { message: "Нэвтрэх хугацаа дууссан байна. Дахин нэвтэрнэ үү." }
  }

  try {
    const companyId = customer.employee?.company_id
    const company = companyId ? await retrieveCompany(companyId) : null
    const saved = buyerValues(customer, company)

    const editable = BUYER_FIELDS.filter((field) =>
      canEditField(field, customer, company)
    )
    if (missingFields(saved).some((field) => !editable.includes(field))) {
      return {
        message:
          "Байгууллагын мэдээлэл дутуу байна. Байгууллагын админ бөглөнө.",
      }
    }

    const values = { ...saved }
    for (const field of editable) {
      values[field] = cleanValue(field, String(input[field] ?? ""))
    }
    const changed = editable.filter(
      (field) => values[field] !== cleanValue(field, saved[field])
    )

    // What was saved before and isn't touched now stays as it is.
    const errors = buyerErrors(values, [
      ...new Set([...changed, ...missingFields(values)]),
    ])
    if (Object.keys(errors).length) {
      return { errors }
    }

    const isRenamed = changed.includes("contact_name")
    if (isRenamed || !customer.phone || changed.includes("phone")) {
      await updateCustomer({
        ...(isRenamed
          ? { first_name: values.contact_name, last_name: "" }
          : {}),
        phone:
          customer.phone && !changed.includes("phone")
            ? customer.phone
            : values.phone,
      })
    }

    if (!company) {
      await createCompany({
        name: values.company_name,
        registration_number: values.registration_number,
        email: customer.email,
        phone: values.phone,
        address: values.address,
        city: values.city,
      })
      return null
    }

    const companyChanges = {
      ...(changed.includes("registration_number") && {
        registration_number: values.registration_number,
      }),
      ...(changed.includes("company_name") && { name: values.company_name }),
      ...(changed.includes("city") && { city: values.city }),
      ...(changed.includes("address") && { address: values.address }),
      ...(changed.includes("phone") && { phone: values.phone }),
    }
    if (customer.employee?.is_admin && Object.keys(companyChanges).length) {
      await updateCompany({ id: company.id, ...companyChanges })
    }
    return null
  } catch (error: any) {
    if (/регистртэй байгууллага бүртгэлтэй/.test(error?.message ?? "")) {
      return {
        errors: {
          registration_number:
            "Энэ байгууллага бүртгэлтэй байна. Байгууллагынхаа админаас эрх авна уу",
        },
      }
    }
    console.error("Couldn't save the buyer", error)
    return { message: storeErrorMessage(error?.message) }
  }
}
