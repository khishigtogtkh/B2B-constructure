import EmptyState from "@/modules/common/components/empty-state"
import { catalogCategories } from "@/lib/catalog-categories"
import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import type { StoreProduct } from "@medusajs/types"
import Link from "next/link"
import { notFound } from "next/navigation"
import { canOrder } from "./availability"
import ProductCard from "@/modules/products/components/product-card"
import { SortMenu } from "./controls"
import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "./catalog.module.css"

export type CatalogQuery = {
  category?: string
  page?: string
  sort?: string
  view?: string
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
  const list = query.view === "list"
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
  const last = Math.ceil(count / limit)
  const pages = [...new Set([1, page - 1, page, page + 1, last])]
    .filter((n) => n > 0 && n <= last)
    .sort((a, b) => a - b)
  const href = (number: number) =>
    base +
    "?" +
    new URLSearchParams({
      page: String(number),
      sort,
      ...(list ? { view: "list" } : {}),
      ...(selected ? { category: selected.id } : {}),
    })
  return (
    <section className={`store-ui ${styles.catalog}`}>
      <div className={styles.toolbar}>
        <div className={styles.title}>
          <h1 className="store-heading">
            {selected ? selected.name : "Бүх бараа"}
          </h1>
          <span>{count}</span>
        </div>
        {selected && <Link href={base}>Бүгдийг харах</Link>}
        <SortMenu sort={sort} list={list} />
      </div>
      <div className={list ? styles.list : styles.grid}>
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            regionId={region.id}
            list={list}
          />
        ))}
      </div>
      {!items.length && (
        <EmptyState title="Энд харуулах бараа алга"
          description="Өөр ангиллаас үзэх эсвэл нэр, кодоор хайгаарай.">
          <Link className="store-button" href={base + (selected || page > 1 ? "/categories" : "/search")}>
            {selected || page > 1 ? "Бүх ангиллыг үзэх" : "Бараа хайх"}
          </Link>
        </EmptyState>
      )}
      {(page > 1 || nextPage) && (
        <nav className={styles.pages} aria-label="Хуудас">
          {page > 1 && (
            <Link
              aria-label="Өмнөх хуудас"
              href={href(Math.min(page - 1, last || 1))}
            >
              <StoreIcon name="left" size={17} />
            </Link>
          )}
          {pages.map((n, i) => (
            <Link
              key={n}
              href={href(n)}
              aria-label={`${n}-р хуудас`}
              aria-current={n === page ? "page" : undefined}
              data-gap={n - pages[i - 1] > 1 || undefined}
            >
              {n}
            </Link>
          ))}
          {nextPage && (
            <Link aria-label="Дараах хуудас" href={href(nextPage)}>
              <StoreIcon name="right" size={17} />
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}

export function CatalogSkeleton() {
  return (
    <section className={`store-ui ${styles.catalog}`} role="status">
      <span className="sr-only">Барааг ачаалж байна…</span>
      <div className={styles.toolbar}>
        <div className="store-skeleton w-48 h-9" />
      </div>
      <div className={styles.grid} aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className={`store-panel ${styles.placeholder}`}>
            <div className="store-skeleton" />
            <div className="store-skeleton" />
            <div className="store-skeleton" />
            <div className="store-skeleton" />
          </div>
        ))}
      </div>
    </section>
  )
}
