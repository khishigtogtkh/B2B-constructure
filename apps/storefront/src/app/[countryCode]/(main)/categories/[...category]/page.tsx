import CategoryTemplate from "@/modules/categories/templates"
import { listCategories } from "@/lib/data/categories"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

function categoryHandle(parts: string[]) {
  try {
    const handle = parts.map(decodeURIComponent).join("/")
    if (handle.length <= 512 && !handle.includes("\0")) return handle
  } catch {}
  notFound()
}

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, countryCode } = await params
  const handle = categoryHandle(category)
  const [item] = await listCategories({
    handle,
    fields: "name,handle,description",
    limit: 1,
  })
  return {
    title: item?.name || "Ангилал",
    description: item?.description || undefined,
    alternates: { canonical: "/" + countryCode + "/categories/" + handle },
  }
}
export default async function CategoryPage({ params, searchParams }: Props) {
  const { category, countryCode } = await params
  return (
    <CategoryTemplate
      countryCode={countryCode}
      handle={categoryHandle(category)}
      query={await searchParams}
    />
  )
}
