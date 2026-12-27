import { catalogCategories } from "@/lib/catalog-categories"
import { SEARCH_PRICE_CURRENCIES } from "@/lib/search-client"
import CatalogHeader from "./catalog-header"

export async function NavigationHeader({
  currencyCode = SEARCH_PRICE_CURRENCIES[0],
}: {
  currencyCode?: string
}) {
  return (
    <CatalogHeader
      categories={await catalogCategories()}
      currencyCode={currencyCode}
    />
  )
}
