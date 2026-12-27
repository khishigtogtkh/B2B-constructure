import CompanyProfile from "@/modules/account/components/company-profile"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Хаяг",
  description: "Байгууллагын хаягаа харах, засах.",
}

export default function Address() {
  return <CompanyProfile lines={["address"]} />
}
