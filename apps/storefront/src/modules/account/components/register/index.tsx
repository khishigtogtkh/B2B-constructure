"use client"

import { signup } from "@/lib/data/customer"
import { LOGIN_VIEW } from "@/modules/account/templates/login-template"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Input from "@/modules/common/components/input"
import { Checkbox, Label, Text } from "@medusajs/ui"
import {
  ChangeEvent,
  InputHTMLAttributes,
  useActionState,
  useState,
} from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
  countryCode: string
  returnTo?: string
}

type Field = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "autoComplete" | "inputMode"
> & { name: string; label: string }

const COMPANY_FIELDS: Field[] = [
  {
    name: "company_name",
    label: "Байгууллагын нэр",
    autoComplete: "organization",
  },
  {
    name: "registration_number",
    label: "Регистрийн дугаар (7 орон)",
    autoComplete: "off",
    inputMode: "numeric",
  },
  { name: "company_address", label: "Хаяг", autoComplete: "street-address" },
  {
    name: "company_city",
    label: "Хот, аймаг",
    autoComplete: "address-level2",
  },
]

const CONTACT_FIELDS: Field[] = [
  { name: "last_name", label: "Овог", autoComplete: "family-name" },
  { name: "first_name", label: "Нэр", autoComplete: "given-name" },
  { name: "phone", label: "Утас", type: "tel", autoComplete: "tel" },
  { name: "email", label: "Имэйл", type: "email", autoComplete: "email" },
  {
    name: "password",
    label: "Нууц үг",
    type: "password",
    autoComplete: "new-password",
  },
]

const Register = ({ setCurrentView, countryCode, returnTo }: Props) => {
  const [message, formAction] = useActionState(signup, null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>({
    company_city: "Улаанбаатар",
  })

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const isValid =
    termsAccepted &&
    [...COMPANY_FIELDS, ...CONTACT_FIELDS].every(
      ({ name }) => !!formData[name]?.trim()
    )

  const renderField = (field: Field) => (
    <Input
      key={field.name}
      {...field}
      required
      className="bg-white"
      value={formData[field.name] ?? ""}
      onChange={handleChange}
      data-testid={`${field.name.replace(/_/g, "-")}-input`}
    />
  )

  return (
    <div
      className="max-w-sm w-full flex flex-col items-start gap-2 my-8"
      data-testid="register-page"
    >
      <Text className="text-4xl text-neutral-950 text-left mb-4">
        Байгууллагаа
        <br />
        бүртгүүлэх
      </Text>
      <form className="w-full flex flex-col" action={formAction}>
        <input type="hidden" name="country_code" value={countryCode} />
        <input type="hidden" name="return_to" value={returnTo ?? ""} />
        <div className="flex flex-col w-full gap-y-4">
          <Text className="font-medium text-neutral-950">Байгууллага</Text>
          {COMPANY_FIELDS.map(renderField)}
          <Text className="font-medium text-neutral-950 mt-2">
            Хариуцсан хүн
          </Text>
          {CONTACT_FIELDS.map(renderField)}
        </div>
        <div className="border-b border-neutral-200 my-6" />
        <ErrorMessage error={message} data-testid="register-error" />
        <div className="flex items-center gap-2">
          <Checkbox
            name="terms"
            id="terms-checkbox"
            data-testid="terms-checkbox"
            checked={termsAccepted}
            onCheckedChange={(checked) => setTermsAccepted(!!checked)}
          />
          <Label
            id="terms-label"
            className="flex items-center text-ui-fg-base !text-xs hover:cursor-pointer !transform-none"
            htmlFor="terms-checkbox"
            data-testid="terms-label"
          >
            Үйлчилгээний нөхцөлийг зөвшөөрч байна.
          </Label>
        </div>
        <SubmitButton
          className="w-full mt-6"
          data-testid="register-button"
          disabled={!isValid}
        >
          Бүртгүүлэх
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        Бүртгэлтэй юу?{" "}
        <button
          type="button"
          onClick={() => setCurrentView(LOGIN_VIEW.LOG_IN)}
          className="underline"
        >
          Нэвтрэх
        </button>
      </span>
    </div>
  )
}

export default Register
