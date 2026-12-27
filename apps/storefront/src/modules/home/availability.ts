import type { StoreProductVariant } from "@medusajs/types"
import { isVariantInStock } from "@/lib/util/inventory"

export function canOrder(v: StoreProductVariant) {
  return isVariantInStock(v) && v.calculated_price?.calculated_amount != null
}
