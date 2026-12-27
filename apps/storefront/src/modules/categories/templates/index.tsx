import { sdk } from "@/lib/config"
import { getRegion } from "@/lib/data/regions"
import { listProducts } from "@/lib/data/products"
import { notFound, redirect } from "next/navigation"
import Listing from "./listing"

type Category = { name: string; handle: string; id: string }
type PriceRange = { min: number; max: number | null }
export type Results = {
  trail: Category[] | null
  /** With how many products each has, further down included. */
  children: (Category & { n: number })[] | null
  total: number
  stocked: number
  prices: (PriceRange & { n: number })[] | null
  facets: { k: string; val: string; n: number }[] | null
  items: { id: string; vid: string }[] | null
}
export default async function CategoryTemplate({
  countryCode,
  handle,
  query,
}: {
  countryCode: string
  /** Without it, products of every category are listed. */
  handle?: string
  query: Record<string, string | string[] | undefined>
}) {
  const region = await getRegion(countryCode)
  if (!region) notFound()
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query))
    for (const part of [value].flat()) if (part) params.append(key, part)
  const number = (key: string) =>
    /^\d{1,12}$/.test(params.get(key) || "") ? Number(params.get(key)) : null
  const choices = params
    .getAll("f")
    .flatMap((raw) => {
      try {
        const pair = JSON.parse(raw)
        if (
          Array.isArray(pair) &&
          pair.length === 2 &&
          pair.every((x) => typeof x === "string") &&
          pair[0].length <= 120 &&
          pair[1].length <= 250
        )
          return [pair]
      } catch {}
      return []
    })
    .slice(0, 60)
  const prices = params
    .getAll("price")
    .flatMap((raw): PriceRange[] => {
      const [, min, max] = raw.match(/^(\d{1,12})-(\d{1,12})?$/) ?? []
      return min && (!max || +max > +min)
        ? [{ min: +min, max: max ? +max : null }]
        : []
    })
    .slice(0, 10)
  const limit = [48, 96].includes(number("limit") || 0)
    ? Number(params.get("limit"))
    : 24
  const page = Math.min(number("page") || 1, 100000)
  const sort =
    ["asc", "desc", "title"].find((s) => s === params.get("sort")) || "new"
  const results = await sdk.client.fetch<Results>("/store/category-list", {
    method: "POST",
    cache: "no-store",
    body: {
      handle,
      currency: region.currency_code,
      choices,
      limit,
      page,
      sort,
      stock: params.get("stock") === "1",
      prices,
    },
  })
  if (handle && !results.trail?.length) notFound()
  if (page > 1 && !results.items?.length) {
    params.delete("page")
    redirect(
      "/" +
        countryCode +
        "/categories" +
        (handle
          ? "/" + handle.split("/").map(encodeURIComponent).join("/")
          : "") +
        "?" +
        params
    )
  }
  const ids = results.items?.map((item) => item.id) || []
  const products = ids.length
    ? (
        await listProducts({
          countryCode,
          queryParams: {
            id: ids,
            limit,
            fields:
              "*variants.calculated_price,*variants.options,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+variants.metadata,+metadata",
          },
        })
      ).response.products
    : []
  const byId = new Map(products.map((p) => [p.id, p]))
  const ordered = ids.flatMap((id) => byId.get(id) || [])
  return (
    <Listing
      results={results}
      currency={region.currency_code}
      regionId={region.id}
      products={ordered}
      page={page}
      limit={limit}
      sort={sort}
    />
  )
}
