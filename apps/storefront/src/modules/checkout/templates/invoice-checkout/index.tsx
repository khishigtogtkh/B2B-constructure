"use client"

import { placeInvoiceOrder } from "@/lib/data/cart"
import ItemsPreviewTemplate from "@/modules/cart/templates/preview"
import CheckoutTotals from "@/modules/checkout/components/checkout-totals"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Divider from "@/modules/common/components/divider"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCart, B2BCustomer, QueryCompany } from "@/types"
import { Container, Heading, Label, Text, Textarea } from "@medusajs/ui"
import { useActionState } from "react"

type InvoiceCheckoutProps = {
  cart: B2BCart
  customer: B2BCustomer
  company: QueryCompany | null
  countryCode: string
}

/** Checkout on one page: review the order, then get an invoice for it. */
const InvoiceCheckout = ({
  cart,
  customer,
  company,
  countryCode,
}: InvoiceCheckoutProps) => {
  const [message, formAction] = useActionState(placeInvoiceOrder, null)

  const details = company
    ? [
        ["Байгууллага", company.name],
        ["Регистр", company.registration_number],
        ["Хаяг", [company.city, company.address].filter(Boolean).join(", ")],
        ["Утас", company.phone],
        [
          "Хариуцсан хүн",
          [customer.last_name, customer.first_name].filter(Boolean).join(" "),
        ],
        ["Имэйл", customer.email],
      ]
    : []

  const problem = !company
    ? "Таны эрх байгууллагад бүртгэлгүй байна. Гараад «Бүртгүүлэх» маягтыг ижил имэйл, нууц үгээр бөглөнө үү."
    : !company.registration_number
    ? "Байгууллагын регистрийн дугаар бүртгэгдээгүй байна. Борлуулагчтай холбогдоно уу."
    : null

  return (
    <form
      action={formAction}
      className="grid grid-cols-1 small:grid-cols-[1fr_416px] content-container gap-2 py-12"
      data-testid="invoice-checkout"
    >
      <input type="hidden" name="country_code" value={countryCode} />

      <div className="flex flex-col gap-y-2">
        <LocalizedClientLink
          href="/cart"
          className="text-sm text-neutral-500 hover:text-neutral-700 mb-2"
        >
          ← Сагс руу буцах
        </LocalizedClientLink>

        {company && (
          <Container className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Heading level="h2">Нэхэмжлэх авах байгууллага</Heading>
              <LocalizedClientLink
                href="/account/company"
                className="text-sm underline text-neutral-500"
              >
                Засах
              </LocalizedClientLink>
            </div>
            <div className="grid small:grid-cols-2 gap-4">
              {details.map(([label, value]) => (
                <div key={label}>
                  <Text className="text-neutral-500 text-sm">{label}</Text>
                  <Text className="text-neutral-950">{value || "-"}</Text>
                </div>
              ))}
            </div>
          </Container>
        )}

        <Container className="p-6">
          <Label htmlFor="notes">Тэмдэглэл (заавал биш)</Label>
          <Textarea
            id="notes"
            name="notes"
            maxLength={1000}
            className="mt-2"
            placeholder="Борлуулагчид хэлэх зүйл"
          />
        </Container>
      </div>

      <Container className="h-fit small:sticky small:top-2 flex flex-col gap-y-2 small:mt-9">
        <ItemsPreviewTemplate
          items={cart.items}
          currencyCode={cart.currency_code}
        />
        <Divider className="my-2" />
        <CheckoutTotals cartOrOrder={cart} />
        <Text className="text-neutral-500 text-xs">
          Захиалсны дараа нэхэмжлэхээ PDF-ээр татаж, дансаар төлнө. Төлбөр
          баталгаажсаны дараа бараагаа агуулахаас авна. Захиалснаар{" "}
          <LocalizedClientLink href="/terms" className="underline">
            үйлчилгээний нөхцөлийг
          </LocalizedClientLink>{" "}
          зөвшөөрч байна.
        </Text>
        <ErrorMessage
          error={problem ?? message}
          data-testid="place-order-error"
        />
        <SubmitButton
          className="w-full mt-2"
          disabled={!!problem}
          data-testid="submit-order-button"
        >
          Захиалж, нэхэмжлэх авах
        </SubmitButton>
      </Container>
    </form>
  )
}

export default InvoiceCheckout
