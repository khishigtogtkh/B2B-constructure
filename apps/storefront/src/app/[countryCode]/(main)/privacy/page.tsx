import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Нууцлалын бодлого",
  description: `${STORE_NAME} дэлгүүр хувийн мэдээллийг хэрхэн цуглуулж, ашигладаг вэ?`,
}

export default function PrivacyPage() {
  return (
    <PolicyPage title="Нууцлалын бодлого">
      <PlaceholderNotice />
      <h2>Захиалгын мэдээлэл</h2>
      <p>
        {STORE_NAME} дэлгүүр таны захиалгыг бэлтгэж, хүргэхийн тулд захиалга хийхдээ оруулсан нэр, имэйл хаяг, хүргэлтийн хаяг зэрэг мэдээллийг цуглуулдаг.
      </p>
      <h2>Төлбөрийн мэдээлэл ба күүки</h2>
      <p>
        Төлбөрийн мэдээллийг төлбөрийн үйлчилгээ үзүүлэгч боловсруулдаг бөгөөд дэлгүүрт хадгалдаггүй. Сагс болон нэвтэрсэн төлөвийг хадгалахын тулд күүки ашигладаг.
      </p>
    </PolicyPage>
  )
}
