"use client"

import { useSession } from "@/lib/context/session-context"
import { getProductsById } from "@/lib/data/products"
import type { StoreProduct } from "@medusajs/types"
import { useEffect, useState } from "react"

/**
 * Product pages are rendered once for everybody with public prices. Signed-in
 * buyers get the prices of their own company here, after the page has loaded.
 */
export function useCustomerPrices(products: StoreProduct[], regionId: string) {
  const customerId = useSession().customer?.id
  const ids = products.map((product) => product.id).join()
  const key = customerId ? customerId + ":" + ids : ""
  const [own, setOwn] = useState<{ key: string; products: StoreProduct[] }>()

  useEffect(() => {
    if (!key) return
    let current = true
    getProductsById({ ids: ids.split(","), regionId })
      .then((priced) => {
        if (current) setOwn({ key, products: priced })
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [key, ids, regionId])

  if (!key || own?.key !== key) return products

  const prices = new Map(
    own.products
      .flatMap((product) => product.variants ?? [])
      .map((variant) => [variant.id, variant.calculated_price])
  )
  return products.map((product) => ({
    ...product,
    variants: (product.variants ?? []).map((variant) => ({
      ...variant,
      calculated_price: prices.get(variant.id) ?? variant.calculated_price,
    })),
  }))
}
