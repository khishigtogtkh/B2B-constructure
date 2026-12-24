import { Metadata } from "next"

import { getStorePolicies } from "@/lib/data/store-policies"
import {
  PoliciesUnavailable,
  PolicyPage,
  ShippingSummary,
} from "@/modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Хүргэлтийн мэдээлэл",
  description: "Хүргэлтийн үнэ, хугацаа.",
}

export default async function ShippingPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current, currencyCode } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title="Хүргэлтийн мэдээлэл">
      {current ? (
        <>
          <p>
            Хүргэх улс — {countryCode.toUpperCase()}. Хүргэлтийн үнэ, хугацааг доор харуулав.
          </p>
          <ShippingSummary policies={current} currencyCode={currencyCode} />
          <p className="text-ui-fg-subtle">
            Захиалга баталгаажуулах үед боломжтой хүргэлтийн арга, эцсийн үнэ харагдана.
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
