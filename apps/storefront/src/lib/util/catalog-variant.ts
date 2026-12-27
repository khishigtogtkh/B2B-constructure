import type { StoreProduct } from "@medusajs/types"
import { canOrder } from "@/modules/home/availability"

export function matchingVariant(product: StoreProduct, query: string) {
  const variants = product.variants ?? []
  const term = query.trim().toLowerCase()
  return (
    variants.find((v) => v.sku?.toLowerCase() === term) ??
    variants.find((v) => v.sku?.toLowerCase().includes(term)) ??
    variants.find(canOrder) ??
    variants[0]
  )
}

export function productHref(handle: string, variantId?: string) {
  return (
    "/products/" +
    handle +
    (variantId ? "?variant=" + encodeURIComponent(variantId) : "")
  )
}
