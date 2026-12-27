import type { Category } from "../../hooks/api/categories";

/** Adds a "Parent › Child" label, and sorts by it. */
export const byParent = <
  T extends Pick<Category, "id" | "name" | "parent_category_id">
>(
  categories: T[]
) => {
  const names = new Map(categories.map(({ id, name }) => [id, name]));

  return categories
    .map((category) => {
      const parent =
        category.parent_category_id && names.get(category.parent_category_id);

      return {
        ...category,
        label: parent ? `${parent} › ${category.name}` : category.name,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "mn"));
};
