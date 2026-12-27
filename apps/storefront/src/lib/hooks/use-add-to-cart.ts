"use client"

import { useSession } from "@/lib/context/session-context"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import type { StoreProduct, StoreProductVariant } from "@medusajs/types"
import { useEffect, useState } from "react"

/** What the cart holds of a variant, how much more fits, and adding to it. */
export function useAddToCart({
  product,
  variant,
  regionId,
}: {
  product: StoreProduct
  variant?: StoreProductVariant
  regionId: string
}) {
  const { cart, refreshSession } = useSession()
  const line = cart?.items?.find(
    (item) => (item.variant_id ?? item.variant?.id) === variant?.id
  )
  const inCart = line?.quantity ?? 0
  const limited = !!variant?.manage_inventory && !variant.allow_backorder
  const stock = limited ? variant.inventory_quantity ?? 0 : 999999999
  const left = Math.max(0, stock - inCart)

  // "Added" is only shown once the cart really holds the new amount.
  const [pending, setPending] = useState<{ add: number; from: number }>()
  const added = !!pending && inCart > pending.from
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setPending(undefined), added ? 1600 : 8000)
    return () => clearTimeout(timer)
  }, [pending, added])

  function add(quantity: number) {
    if (!variant) return
    addToCartEventBus.emitCartAdd({
      regionId,
      lineItems: [{ productVariant: { ...variant, product }, quantity }],
    })
    setPending({ add: quantity, from: inCart })
  }

  return {
    line,
    inCart,
    limited,
    stock,
    left,
    pending,
    added,
    add,
    refreshSession,
  }
}
