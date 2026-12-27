import { Metadata } from "next"

import { getStorePolicies } from "@/lib/data/store-policies"
import { PoliciesUnavailable, PolicyPage } from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Бараа буцаах нөхцөл",
  description: "Бараагаа хэрхэн буцааж, төлбөрөө буцаан авах вэ?",
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title="Бараа буцаах нөхцөл">
      {current ? (
        <>
          <h2>Буцаах хугацаа</h2>
          <p>
            Барааг хүлээн авснаас хойш {current.returnWindowDays} хоногийн дотор шуудангаар буцааж болно.
          </p>
          <h2>Буцаалтын зардал</h2>
          <p>
            {current.freeReturns
              ? "Буцаан илгээх зардалгүй."
              : "Буцаан илгээх зардлыг худалдан авагч хариуцна."}
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
