import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Холбоо барих",
  description: `${STORE_NAME} дэлгүүртэй холбоо барих мэдээлэл.`,
}

export default function ContactPage() {
  return (
    <PolicyPage title="Холбоо барих">
      <PlaceholderNotice />
      <p>
        Захиалга, хүргэлт, буцаалтын талаар лавлах бол {STORE_NAME}{" "}
        дэлгүүрийн харилцагчийн үйлчилгээтэй холбогдоорой. Захиалгын дугаараа заавал мэдэгдэнэ үү.
      </p>
    </PolicyPage>
  )
}
