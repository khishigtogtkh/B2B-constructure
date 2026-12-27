"use client"

import { useCustomerPrices } from "@/lib/hooks/use-customer-prices"
import ProductCard from "@/modules/products/components/product-card"
import type { StoreProduct } from "@medusajs/types"
import styles from "./related-products.module.css"

export default function RelatedList({
  products,
  regionId,
}: {
  products: StoreProduct[]
  regionId: string
}) {
  const priced = useCustomerPrices(products, regionId)

  return (
    <section
      className={styles.related}
      data-testid="related-products-container"
    >
      <h2>Ижил төрлийн бараа</h2>
      <div className={styles.grid}>
        {priced.map((product) => (
          <ProductCard key={product.id} product={product} regionId={regionId} />
        ))}
      </div>
    </section>
  )
}
