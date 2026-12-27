import CategoryTemplate from "@/modules/categories/templates"
import type { Metadata } from "next"

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { countryCode } = await params

  return {
    title: "Бүх ангилал",
    description: "Бүх барааг ангилал, үнэ, брэнд, үлдэгдлээр шүүж үзээрэй.",
    alternates: { canonical: "/" + countryCode + "/categories" },
  }
}

export default async function AllCategories({ params, searchParams }: Props) {
  const { countryCode } = await params

  return (
    <CategoryTemplate countryCode={countryCode} query={await searchParams} />
  )
}
