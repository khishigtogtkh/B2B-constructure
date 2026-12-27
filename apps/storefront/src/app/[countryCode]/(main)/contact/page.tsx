import { Metadata } from "next"

import { STORE_NAME } from "@/lib/util/site"
import { storeContact } from "@/modules/policies/links"
import { PolicyPage } from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Холбоо барих",
  description: `${STORE_NAME} дэлгүүртэй холбоо барих мэдээлэл.`,
}

export default function ContactPage() {
  return (
    <PolicyPage title="Холбоо барих">
      <p>Захиалга, төлбөр эсвэл буцаалтын талаар лавлахдаа захиалгын дугаараа бэлдээрэй. Дугаарыг захиалгын түүхээс харж болно.</p>
      {storeContact.phone || storeContact.email || storeContact.address || storeContact.hours ? (
        <dl>
          {storeContact.phone && <>
            <dt>Утас</dt>
            <dd><a href={"tel:" + storeContact.phone.replace(/[^+0-9]/g, "")}>{storeContact.phone}</a></dd>
          </>}
          {storeContact.email && <>
            <dt>Имэйл</dt>
            <dd><a href={"mailto:" + storeContact.email}>{storeContact.email}</a></dd>
          </>}
          {storeContact.address && <><dt>Хаяг</dt><dd>{storeContact.address}</dd></>}
          {storeContact.hours && <><dt>Ажиллах цаг</dt><dd>{storeContact.hours}</dd></>}
        </dl>
      ) : (
        <p role="status">Холбоо барих мэдээлэл хараахан нийтлэгдээгүй байна.</p>
      )}
    </PolicyPage>
  )
}
