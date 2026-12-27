import { arrayMove } from "@dnd-kit/sortable";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import { flattenTree } from "./category-tree";

export type TreeCategory = Pick<
  AdminCategory,
  "id" | "name" | "is_active" | "is_internal" | "parent_category_id"
> & {
  product_count: number;
  /** Not saved yet. */
  is_new?: boolean;
  /** Was elsewhere before, and isn't saved here yet. */
  is_moved_in?: boolean;
};

export type TreeRow = { category: TreeCategory; depth: number };

/** How far a row is indented for each level, in pixels. */
export const INDENT = 32;

/**
 * Where a dragged row would land: under the row above it when dragged to the
 * right, and up to the level of the row below it when dragged to the left.
 */
export const projectDrop = (
  rows: TreeRow[],
  activeId: string,
  overId: string,
  offset: number,
  rootId: string | null
) => {
  const activeIndex = rows.findIndex(({ category }) => category.id === activeId);
  const overIndex = rows.findIndex(({ category }) => category.id === overId);

  if (activeIndex < 0 || overIndex < 0) {
    return null;
  }

  const moved = arrayMove(rows, activeIndex, overIndex);
  const previous = moved[overIndex - 1];
  const next = moved[overIndex + 1];
  const maxDepth = previous ? previous.depth + 1 : 0;
  const minDepth = next?.depth ?? 0;
  const depth = Math.max(
    minDepth,
    Math.min(maxDepth, rows[activeIndex].depth + Math.round(offset / INDENT))
  );

  const findParent = () => {
    if (!depth) {
      return rootId;
    }

    // The closest one above that is one level up
    for (let i = overIndex - 1; i >= 0; i--) {
      if (moved[i].depth === depth - 1) {
        return moved[i].category.id;
      }
    }

    return rootId;
  };

  return { depth, minDepth, maxDepth, parentId: findParent() };
};

/** Puts a category where another one is, along with everything under it. */
export const moveCategory = <T extends TreeCategory>(
  categories: T[],
  activeId: string,
  overId: string,
  parentId: string | null,
  rootId: string | null
): T[] => {
  const flat = flattenTree(categories, undefined, rootId).map(
    ({ category }) => category
  );
  const indexOf = (id: string) => flat.findIndex((other) => other.id === id);

  return arrayMove(flat, indexOf(activeId), indexOf(overId)).map((category) =>
    category.id === activeId
      ? { ...category, parent_category_id: parentId }
      : category
  );
};
