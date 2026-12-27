import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Үйлчилгээний нөхцөл",
  description: `${STORE_NAME} дэлгүүрээс худалдан авалт хийх нөхцөл.`,
}

export default function TermsPage() {
  return (
    <PolicyPage title="Үйлчилгээний нөхцөл">
      <PlaceholderNotice />
      <h2>Захиалга ба үнэ</h2>
      <p>
        Та {STORE_NAME} дэлгүүрт захиалга өгснөөр эдгээр нөхцөлийг зөвшөөрнө. Барааны үнэ, үлдэгдэл, хүргэлтийн сонголтыг бүтээгдэхүүний хуудас болон захиалга баталгаажуулах үед харуулна. Эдгээр нь урьдчилан мэдэгдэлгүйгээр өөрчлөгдөж болно.
      </p>
      <h2>Төлбөр ба буцаалт</h2>
      <p>
        Төлбөр хүлээн авсны дараа захиалгыг имэйлээр баталгаажуулна. Бараа болон төлбөрийн буцаалтыг бараа буцаах нөхцөлийн дагуу шийдвэрлэнэ.
      </p>
    </PolicyPage>
  )
}
