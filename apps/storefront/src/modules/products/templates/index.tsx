import { catalogCategories } from "@/lib/catalog-categories"
import CatalogPath from "@/modules/common/components/catalog-path"
import ProductBuy, {
  SelectedProductBuy,
} from "@/modules/products/components/product-buy"
import ProductGallery from "@/modules/products/components/product-gallery"
import RelatedProducts from "@/modules/products/components/related-products"
import type { StoreProduct, StoreRegion } from "@medusajs/types"
import { Suspense } from "react"
import Markdown from "react-markdown"
import styles from "./product.module.css"

type Category = Awaited<ReturnType<typeof catalogCategories>>[number]

/** From the root down to the deepest category the product is in. */
async function categoryTrail(product: StoreProduct) {
  const byId = new Map((await catalogCategories()).map((c) => [c.id, c]))
  let longest: Category[] = []
  for (const { id } of product.categories ?? []) {
    const trail: Category[] = []
    let category = byId.get(id)
    while (category && !trail.includes(category)) {
      trail.unshift(category)
      category = category.parent ? byId.get(category.parent) : undefined
    }
    if (trail.length > longest.length) longest = trail
  }
  return longest
}

/** What the dashboard has filled in. Nothing is shown for the rest. */
function specsOf(product: StoreProduct) {
  const specs = Object.entries(product.metadata ?? {}).flatMap(
    ([name, value]) =>
      typeof value === "string" && value.trim() ? [{ name, value }] : []
  )
  if (product.weight) {
    specs.push({ name: "Жин", value: product.weight + " г" })
  }
  if (product.height && product.width && product.length) {
    specs.push({
      name: "Өндөр × өргөн × урт",
      value: `${product.height} × ${product.width} × ${product.length} мм`,
    })
  }
  return specs
}

export default async function ProductTemplate({
  product,
  region,
  countryCode,
}: {
  product: StoreProduct
  region: StoreRegion
  countryCode: string
}) {
  const trail = await categoryTrail(product)
  const specs = specsOf(product)
  const description = product.description?.trim() ?? ""
  const short = description.length <= 180 && !description.includes("\n")
  const intro = product.subtitle?.trim() || (short ? description : "")

  return (
    <div className={`store-ui ${styles.background}`}>
      <div className={styles.page} data-testid="product-container">
        <CatalogPath
          items={[
            { label: "Нүүр", href: "/" + countryCode },
            ...trail.map((c) => ({
              label: c.name,
              href: "/" + countryCode + "/categories/" + c.handle,
            })),
            { label: product.title },
          ]}
        />
        <div className={`store-panel ${styles.top}`}>
          <ProductGallery product={product} />
          <div className={styles.panel}>
            <h1 data-testid="product-title">{product.title}</h1>
            {intro && <p className={styles.intro}>{intro}</p>}
            <Suspense
              fallback={<ProductBuy product={product} regionId={region.id} />}
            >
              <SelectedProductBuy product={product} regionId={region.id} />
            </Suspense>
          </div>
        </div>
        <div className={styles.details}>
          {specs.length > 0 && (
            <section className={`store-panel ${styles.specs}`}>
              <h2>Техникийн үзүүлэлт</h2>
              <dl>
                {specs.map(({ name, value }) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {description && description !== intro && (
            <section className={`store-panel ${styles.description}`}>
              <h2>Барааны тайлбар</h2>
              <Markdown>{description}</Markdown>
            </section>
          )}
        </div>
        <Suspense fallback={null}>
          <RelatedProducts
            product={product}
            categoryId={trail.at(-1)?.id}
            regionId={region.id}
            countryCode={countryCode}
          />
        </Suspense>
      </div>
    </div>
  )
}
