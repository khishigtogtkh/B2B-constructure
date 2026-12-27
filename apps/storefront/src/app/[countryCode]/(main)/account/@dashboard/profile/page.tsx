import { retrieveCustomer } from "@/lib/data/customer"
import { personLines } from "@/lib/util/profile"
import ProfileLines from "@/modules/account/components/profile-lines"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Хувийн мэдээлэл",
  description: "Хувийн мэдээллээ харах, засах.",
}

export default async function Profile() {
  const customer = await retrieveCustomer()

  // Rendered next to the login form, which is what guests get to see
  if (!customer) return null

  return <ProfileLines lines={personLines(customer)} />
}
