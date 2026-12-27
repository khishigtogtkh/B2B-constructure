import type { AdminCategory } from "../../../api/admin/category-list/list-categories";

/**
 * Barilga keeps two settings for it, but a customer only sees a category when
 * both allow it.
 */
export const isVisible = ({
  is_active,
  is_internal,
}: Pick<AdminCategory, "is_active" | "is_internal">) =>
  is_active && !is_internal;

export const VISIBLE = { color: "green", label: "Дэлгүүрт харагдана" } as const;
export const HIDDEN = { color: "grey", label: "Нуусан" } as const;
