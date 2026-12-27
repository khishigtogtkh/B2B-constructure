import EmptyState from "@/modules/common/components/empty-state"
import { searchPage } from "@/lib/data/catalog-search"
import { matchingVariant } from "@/lib/util/catalog-variant"
import CatalogPath from "@/modules/common/components/catalog-path"
import StoreIcon from "@/modules/common/icons/store-icon"
import { ViewMode } from "@/modules/home/controls"
import { getRegion } from "@/lib/data/regions"
import catalog from "@/modules/home/catalog.module.css"
import ProductCard from "@/modules/products/components/product-card"
import { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

type Params = { view?: string; q?: string | string[]; page?: string | string[] }
type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Params>
}

const readSearch = ({ q, page }: Params) => {
  const number = [page].flat()[0] ?? ""
  return {
    query: [q].flat()[0]?.trim().slice(0, 200) ?? "",
    page: /^[1-9]\d{0,4}$/.test(number) ? Number(number) : 1,
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { query } = readSearch(await props.searchParams)
  return {
    title: query ? `«${query}» хайлтын үр дүн` : "Хайх",
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage(props: Props) {
  const { countryCode } = await props.params
  const params = await props.searchParams
  const { query, page } = readSearch(params)
  const list = params.view === "list"

  const region = await getRegion(countryCode)
  if (!region) {
    notFound()
  }

  const { products, count, pages } = await searchPage(countryCode, query, page)
  const href = (page: number) =>
    `/${countryCode}/search?${new URLSearchParams({
      q: query,
      ...(list ? { view: "list" } : {}),
      ...(page > 1 ? { page: String(page) } : {}),
    })}`

  if (count && page > pages) {
    redirect(href(pages))
  }

  return (
    <section
      className={`store-ui ${catalog.catalog} ${catalog.searchPage}`}
      data-testid="search-container"
    >
      <div className={catalog.path}>
        <CatalogPath
          items={[
            { label: "Нүүр", href: "/" + countryCode },
            { label: "Хайлт" },
          ]}
        />
      </div>
      <div className={catalog.toolbar}>
        <div className={catalog.title}>
          <h1 className="store-heading">
            {query ? "«" + query + "»" : "Бараа хайх"}
          </h1>
          {query && <span>{count} бараа</span>}
        </div>
        {count > 0 && <ViewMode list={list} />}
      </div>
      {products.length > 0 ? (
        <div
          className={list ? catalog.list : catalog.grid}
          data-testid="search-results"
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              regionId={region.id}
              list={list}
              showSku
              initialVariantId={matchingVariant(product, query)?.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="search"
          title={query ? "Тохирох бараа олдсонгүй" : "Та ямар бараа хайж байна вэ?"}
          description={query ? "Нэрийг товчилж эсвэл барааны кодоор нь хайгаарай." : "Дээрх талбарт барааны нэр эсвэл кодоо бичнэ үү."}
        >
          <Link className="store-button" href={`/${countryCode}/categories`}>
            Бүх ангиллыг үзэх
          </Link>
        </EmptyState>
      )}
      {pages > 1 && (
        <nav className={catalog.pages} aria-label="Хайлтын хуудас">
          {page > 1 && (
            <Link href={href(page - 1)} aria-label="Өмнөх хуудас">
              <StoreIcon name="left" />
            </Link>
          )}
          {Array.from(
            { length: Math.min(5, pages) },
            (_, i) => Math.max(1, Math.min(page - 2, pages - 4)) + i
          ).map((n) => (
            <Link
              key={n}
              href={href(n)}
              aria-current={n === page ? "page" : undefined}
            >
              {n}
            </Link>
          ))}
          {page < pages && (
            <Link href={href(page + 1)} aria-label="Дараах хуудас">
              <StoreIcon name="right" />
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}
