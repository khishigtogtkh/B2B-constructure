"use client"

import { saveBuyer } from "@/lib/data/buyer"
import {
  BuyerErrors,
  buyerErrors,
  BuyerField,
  BuyerValues,
} from "@/lib/util/buyer"
import BuyerFields, {
  focusFirstError,
} from "@/modules/checkout/components/buyer-fields"
import { toast } from "@medusajs/ui"
import { useRouter } from "next/navigation"
import { FormEvent, useState, useTransition } from "react"

/** Asks for the details an order needs, for those who fill them in up front. */
export default function BuyerCard({
  saved,
  fields,
}: {
  saved: BuyerValues
  fields: BuyerField[]
}) {
  const router = useRouter()
  const [values, setValues] = useState({
    ...saved,
    city: saved.city || "Улаанбаатар",
  })
  const [errors, setErrors] = useState<BuyerErrors>({})
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isPending) return
    const found = buyerErrors(values, fields)
    setErrors(found)
    if (Object.keys(found).length) {
      focusFirstError(found, fields)
      return
    }
    startTransition(async () => {
      const problem = await saveBuyer(values).catch(() => ({
        message: "Хадгалж чадсангүй. Дахин оролдоно уу.",
        errors: undefined,
      }))
      if (problem?.errors) {
        setErrors(problem.errors)
        focusFirstError(problem.errors, fields)
      } else if (problem) {
        toast.error(problem.message ?? "Хадгалж чадсангүй. Дахин оролдоно уу.")
      } else {
        toast.success("Мэдээлэл хадгалагдлаа")
        router.refresh()
      }
    })
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="store-panel p-4 md:p-6"
      data-testid="buyer-card"
    >
      <BuyerFields
        compact
        fields={fields}
        values={values}
        errors={errors}
        onChange={(changes) =>
          setValues((current) => ({ ...current, ...changes }))
        }
        onErrors={(changes) =>
          setErrors((current) => ({ ...current, ...changes }))
        }
      />
      <button
        type="submit"
        disabled={isPending}
        className="store-button mt-2"
      >
        {isPending ? "Хадгалж байна…" : "Хадгалах"}
      </button>
    </form>
  )
}
