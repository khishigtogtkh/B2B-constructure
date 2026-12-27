import { permanentRedirect } from "next/navigation"

/** Where all products used to be listed. */
export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params

  permanentRedirect(`/${countryCode}/categories`)
}
