import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { BUYER_FIELDS, buyerValues } from "@/lib/util/buyer"
import { profileLines, type ProfileLines as Lines } from "@/lib/util/profile"
import BuyerCard from "@/modules/account/components/buyer-card"
import CompanyPeople from "@/modules/account/components/company-people"
import ProfileLines from "@/modules/account/components/profile-lines"

/** The chosen lines about the company, or its registration if there is none. */
export default async function CompanyProfile({
  lines,
  hasPeople = false,
}: {
  lines: (keyof Lines)[]
  hasPeople?: boolean
}) {
  const customer = await retrieveCustomer()

  // Rendered next to the login form, which is what guests get to see
  if (!customer) return null

  const companyId = customer.employee?.company_id
  const company = companyId ? await retrieveCompany(companyId) : null

  if (!company) {
    return (
      <BuyerCard saved={buyerValues(customer, null)} fields={BUYER_FIELDS} />
    )
  }

  const all = profileLines(customer, company)

  return (
    <>
      <ProfileLines lines={lines.map((line) => all[line])} />
      {hasPeople && <CompanyPeople company={company} />}
    </>
  )
}
