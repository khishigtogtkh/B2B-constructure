import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import ApprovalSettingsCard from "@/modules/account/components/approval-settings-card"
import CompanyProfile from "@/modules/account/components/company-profile"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Байгууллага",
  description: "Байгууллагын мэдээллээ харах, засах.",
}

const ApprovalSettings = async () => {
  const customer = await retrieveCustomer()
  const companyId = customer?.employee?.company_id

  return companyId ? (
    <div className="mt-8">
      <ApprovalSettingsCard
        company={await retrieveCompany(companyId)}
        customer={customer}
      />
    </div>
  ) : null
}

export default function Company() {
  return (
    <>
      <CompanyProfile
        lines={["name", "number", "address", "phone", "email"]}
        hasPeople
      />
      {QUOTES_APPROVALS_ENABLED && <ApprovalSettings />}
    </>
  )
}
