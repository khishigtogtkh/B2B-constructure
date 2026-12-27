"use server"

import { listProducts } from "@/lib/data/products"
import { matchingVariant, productHref } from "@/lib/util/catalog-variant"
import { sizeAndUnit } from "@/lib/util/size-and-unit"
import { convertToLocale } from "@/lib/util/money"

// Suggestions and the paginated results use the same region, customer and query.
async function search(
  countryCode: string,
  term: string,
  page: number,
  limit: number
) {
  const q = term.trim().slice(0, 200)
  if (!q) return { products: [], count: 0 }
  return (
    await listProducts({
      countryCode,
      pageParam: page,
      queryParams: {
        q,
        limit,
        fields:
          "*variants.calculated_price,*variants.options,+variants.sku,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+variants.metadata,+metadata",
      },
    })
  ).response
}

export async function searchPage(
  countryCode: string,
  term: string,
  page: number
) {
  const limit = 24
  const result = await search(countryCode, term, page, limit)
  return { ...result, pages: Math.ceil(result.count / limit) }
}

export async function suggestProducts(countryCode: string, term: string) {
  const { products, count } = await search(countryCode, term, 1, 8)
  return {
    count,
    items: products.map((product) => {
      const variant = matchingVariant(product, term)
      const price = variant?.calculated_price
      const { size, unit } = sizeAndUnit(variant)
      return {
        id: product.id,
        title: product.title,
        thumbnail: product.thumbnail,
        href: productHref(product.handle, variant?.id),
        size,
        unit,
        sku: variant?.sku,
        price:
          price?.calculated_amount != null && price.currency_code
            ? convertToLocale({
                amount: price.calculated_amount,
                currency_code: price.currency_code,
              })
            : null,
      }
    }),
  }
}
