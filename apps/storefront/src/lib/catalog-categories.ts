import { listCategories } from "@/lib/data/categories"
import { cache } from "react"

/** Every category, in the order set in the dashboard. */
export const catalogCategories = cache(async () => {
  const categories = await listCategories({
    fields: "id,name,handle,parent_category_id,parent_category.id",
    limit: 1000,
    order: "rank",
  })
  return categories.map(
    ({ id, name, handle, parent_category_id, parent_category }) => ({
      id,
      handle,
      name,
      parent: parent_category_id || parent_category?.id,
    })
  )
})
