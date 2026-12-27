import { catalogCategories } from "@/lib/catalog-categories"
import CatalogHeader from "./catalog-header"

export async function NavigationHeader() {
  return <CatalogHeader categories={await catalogCategories()} />
}
