import CompanyProfile from "@/modules/account/components/company-profile"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Миний бүртгэл",
  description: "Байгууллагын мэдээлэл, захиалга хийх эрхтэй хүмүүс.",
}

export default function Overview() {
  return (
    <CompanyProfile
      lines={["name", "number", "address", "person", "phone", "email"]}
      hasPeople
    />
  )
}
