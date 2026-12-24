"use client"

import { updateCompany } from "@/lib/data/companies"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import { StoreCompanyResponse } from "@/types"
import { Container, Text, toast } from "@medusajs/ui"
import { FormEvent, useState } from "react"

const EDITABLE_FIELDS = [
  { name: "name", label: "Байгууллагын нэр", type: "text" },
  { name: "email", label: "Имэйл", type: "email" },
  { name: "phone", label: "Утас", type: "tel" },
  { name: "address", label: "Хаяг", type: "text" },
  { name: "city", label: "Хот, аймаг", type: "text" },
] as const

const CompanyCard = ({
  company,
  canEdit,
}: StoreCompanyResponse & { canEdit: boolean }) => {
  const getCompanyData = () => ({
    name: company.name,
    email: company.email,
    phone: company.phone ?? "",
    address: company.address ?? "",
    city: company.city ?? "",
  })

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [companyData, setCompanyData] = useState(getCompanyData)

  const handleEdit = () => {
    setCompanyData(getCompanyData())
    setIsEditing(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      await updateCompany({ id: company.id, ...companyData })
      setIsEditing(false)
      toast.success("Мэдээлэл хадгалагдлаа")
    } catch {
      toast.error("Хадгалж чадсангүй. Дахин оролдоно уу.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Container className="p-0 overflow-hidden h-fit">
      <form onSubmit={handleSave}>
        <div className="grid small:grid-cols-2 gap-4 border-b border-neutral-200 p-4">
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-neutral-950">
              Регистрийн дугаар
            </Text>
            <Text
              className="text-neutral-500"
              data-testid="company-registration-number"
            >
              {company.registration_number || "-"}
            </Text>
            {isEditing && (
              <Text className="text-neutral-500 text-xs">
                Өөрчлөх бол борлуулагчтай холбогдоно уу.
              </Text>
            )}
          </div>
          {EDITABLE_FIELDS.map(({ name, label, type }) => (
            <div key={name} className="flex flex-col gap-y-2">
              <Text className="font-medium text-neutral-950">{label}</Text>
              {isEditing ? (
                <Input
                  label={label}
                  name={name}
                  type={type}
                  required
                  value={companyData[name]}
                  onChange={(e) =>
                    setCompanyData({ ...companyData, [name]: e.target.value })
                  }
                />
              ) : (
                <Text className="text-neutral-500">{company[name] || "-"}</Text>
              )}
            </div>
          ))}
        </div>
        {canEdit && (
          <div className="flex items-center justify-end gap-2 bg-neutral-50 p-4">
            {isEditing ? (
              <>
                <Button
                  key="cancel"
                  type="button"
                  variant="secondary"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                >
                  Болих
                </Button>
                <Button
                  key="save"
                  type="submit"
                  variant="primary"
                  isLoading={isSaving}
                >
                  Хадгалах
                </Button>
              </>
            ) : (
              <Button
                key="edit"
                type="button"
                variant="secondary"
                onClick={handleEdit}
              >
                Засах
              </Button>
            )}
          </div>
        )}
      </form>
    </Container>
  )
}

export default CompanyCard
