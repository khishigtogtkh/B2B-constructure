import type { AdminCategory } from "../../../api/admin/category-list/list-categories";

const TOP = "";

/** Categories by what they are under, in order. The top level is under null. */
export const groupByParent = <
  T extends Pick<AdminCategory, "id" | "parent_category_id">
>(
  categories: T[]
) => {
  const groups = new Map<string, T[]>();

  for (const category of categories) {
    const key = category.parent_category_id ?? TOP;
    groups.set(key, [...(groups.get(key) ?? []), category]);
  }

  return (parentId: string | null) => groups.get(parentId ?? TOP) ?? [];
};

/** The tree as rows from top to bottom, each with its depth. */
export const flattenTree = <
  T extends Pick<AdminCategory, "id" | "parent_category_id">
>(
  categories: T[],
  isOpen: (category: T) => boolean = () => true,
  /** Shows only what is under it. */
  rootId: string | null = null
) => {
  const childrenOf = groupByParent(categories);
  const rows: { category: T; depth: number }[] = [];

  const add = (parentId: string | null, depth: number) => {
    for (const category of childrenOf(parentId)) {
      rows.push({ category, depth });

      if (isOpen(category)) {
        add(category.id, depth + 1);
      }
    }
  };

  add(rootId, 0);

  return rows;
};

/** What a category is under, from the top level down. */
export const getAncestors = <
  T extends Pick<AdminCategory, "id" | "parent_category_id">
>(
  categories: T[],
  parentId: string | null
) => {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const ancestors: T[] = [];
  let parent = parentId ? byId.get(parentId) : undefined;

  while (parent && !ancestors.includes(parent)) {
    ancestors.unshift(parent);
    parent = parent.parent_category_id
      ? byId.get(parent.parent_category_id)
      : undefined;
  }

  return ancestors;
};

/** Everything under a category, at any depth. */
export const getDescendants = <
  T extends Pick<AdminCategory, "id" | "parent_category_id">
>(
  categories: T[],
  id: string
) => {
  const childrenOf = groupByParent(categories);
  const collect = (id: string): T[] =>
    childrenOf(id).flatMap((child) => [child, ...collect(child.id)]);

  return collect(id);
};
