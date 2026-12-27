import { listProducts } from "@/lib/data/products"
import type { StoreProduct } from "@medusajs/types"
import RelatedList from "./related-list"

const COUNT = 5

/** Others from the same category. */
export default async function RelatedProducts({
  product,
  categoryId,
  regionId,
  countryCode,
}: {
  product: StoreProduct
  categoryId?: string
  regionId: string
  countryCode: string
}) {
  if (!categoryId) return null

  const { response } = await listProducts({
    countryCode,
    queryParams: {
      category_id: [categoryId],
      limit: COUNT + 1,
      fields:
        "*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder",
    },
  })
  const products = response.products
    .filter(({ id }) => id !== product.id)
    .slice(0, COUNT)

  return products.length ? (
    <RelatedList products={products} regionId={regionId} />
  ) : null
}
