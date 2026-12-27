import { catalogCategories } from "@/lib/catalog-categories"
import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import type { StoreProduct } from "@medusajs/types"
import Link from "next/link"
import { notFound } from "next/navigation"
import { canOrder } from "./availability"
import ProductCard from "@/modules/products/components/product-card"
import { SortMenu } from "./controls"
import styles from "./catalog.module.css"

export type CatalogQuery = {
  category?: string
  page?: string
  sort?: string
}

// Keep server pagination stable. Alternate categories within each availability group.
function diversify(products: StoreProduct[]) {
  const buckets = new Map<string, number>()
  return products
    .map((product) => {
      const unavailable = product.variants?.some(canOrder) ? 0 : 1
      const key = unavailable + ":" + (product.categories?.[0]?.id || "")
      const rank = buckets.get(key) || 0
      buckets.set(key, rank + 1)
      return { product, unavailable, rank }
    })
    .sort((a, b) => a.unavailable - b.unavailable || a.rank - b.rank)
    .map((p) => p.product)
}

export default async function Catalog({
  countryCode,
  query,
}: {
  countryCode: string
  query: CatalogQuery
}) {
  const [region, categories] = await Promise.all([
    getRegion(countryCode),
    catalogCategories(),
  ])
  if (!region) notFound()
  const base = "/" + countryCode
  const selected = categories.find((c) => c.id === query.category)
  const group = new Set<string>()
  if (selected) {
    group.add(selected.id)
    for (const id of group)
      categories.forEach((c) => {
        if (c.parent === id) group.add(c.id)
      })
  }
  const page = /^[1-9]\d{0,5}$/.test(query.page || "") ? Number(query.page) : 1
  const sort =
    query.sort === "title" || query.sort === "new" ? query.sort : "default"
  const limit = 20
  const {
    response: { products, count },
    nextPage,
  } = await listProducts({
    countryCode,
    pageParam: page,
    queryParams: {
      limit,
      order: sort === "title" ? "title" : "-created_at",
      ...(selected ? { category_id: [...group] } : {}),
      fields:
        "*variants.calculated_price,*variants.options,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,*categories",
    },
  })
  const items = sort === "default" ? diversify(products) : products
  const href = (number: number) =>
    base +
    "?" +
    new URLSearchParams({
      page: String(number),
      sort,
      ...(selected ? { category: selected.id } : {}),
    })
  return (
    <section className={styles.catalog}>
      <div className={styles.toolbar}>
        <h1>
          {selected ? selected.name : "Бүх бүтээгдэхүүн"}{" "}
          <span>{count} бараа</span>
        </h1>
        {selected && <Link href={base}>Бүгдийг харах</Link>}
        <SortMenu sort={sort} />
      </div>
      <div className={styles.grid}>
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            regionId={region.id}
          />
        ))}
      </div>
      {!items.length && (
        <p className="py-10">
          Энд харуулах бараа алга. <Link href={base}>Бүх барааг харах</Link>
        </p>
      )}
      {(page > 1 || nextPage) && (
        <nav className={styles.pages} aria-label="Хуудас">
          {page > 1 && <Link href={href(page - 1)}>← Өмнөх</Link>}
          {items.length > 0 && (
            <span>
              {page} / {Math.ceil(count / limit)}
            </span>
          )}
          {nextPage && <Link href={href(nextPage)}>Дараах →</Link>}
        </nav>
      )}
    </section>
  )
}
