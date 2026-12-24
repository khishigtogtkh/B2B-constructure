import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import ApprovalSettingsCard from "@/modules/account/components/approval-settings-card"
import CompanyCard from "@/modules/account/components/company-card"
import { Heading } from "@medusajs/ui"
import { notFound } from "next/navigation"

export default async function Company() {
  const customer = await retrieveCustomer()

  if (!customer?.employee?.company_id) return notFound()

  const company = await retrieveCompany(customer.employee.company_id)

  return (
    <div className="w-full">
      <div className="mb-8 flex flex-col gap-y-4">
        <Heading level="h2" className="text-lg text-neutral-950">
          Байгууллагын мэдээлэл
        </Heading>
        <CompanyCard company={company} canEdit={customer.employee.is_admin} />
      </div>
      {QUOTES_APPROVALS_ENABLED && (
        <div className="mb-8 flex flex-col gap-y-4">
          <Heading level="h2" className="text-lg text-neutral-950">
            Худалдан авалт батлуулах тохиргоо
          </Heading>
          <ApprovalSettingsCard company={company} customer={customer} />
        </div>
      )}
    </div>
  )
}
