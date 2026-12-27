import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import type {
  AdminSaveCategoryOrderType,
  AdminUpdateCategoryType,
} from "../../../api/admin/category-list/validators";
import { latinHandle, makeUnique } from "../../../utils/latin-handle";
import { sdk } from "../../lib/client";

// The dashboard's own key, so its category lists refresh too
const CATEGORIES = ["categories"];

export type Category = {
  id: string;
  name: string;
  handle: string;
  is_active: boolean;
  parent_category_id: string | null;
};

export const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

export const useCategories = () =>
  useQuery({
    queryKey: [...CATEGORIES, "all"],
    queryFn: async () => {
      const { product_categories } = await sdk.admin.productCategory.list({
        limit: 500,
        fields: "id,name,handle,is_active,parent_category_id",
      });

      return product_categories.map((category): Category => ({
        id: category.id,
        name: cleanName(category.name),
        handle: category.handle,
        is_active: category.is_active,
        parent_category_id: category.parent_category_id,
      }));
    },
  });

/** Creates a category from its name, filling in everything else. */
export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();

  return useMutation({
    mutationFn: (input: { name: string; parentId?: string }) =>
      sdk.admin.productCategory.create({
        name: input.name,
        handle: makeUnique(
          latinHandle(input.name) || "angilal",
          new Set(categories.map(({ handle }) => handle))
        ),
        is_active: true,
        is_internal: false,
        parent_category_id: input.parentId,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CATEGORIES }),
  });
};

const CATEGORY_TREE = [...CATEGORIES, "list", "tree"];

/** Every category in its saved order, with its product count. */
export const useCategoryTree = () =>
  useQuery({
    queryKey: CATEGORY_TREE,
    queryFn: async () => {
      const { categories } = await sdk.client.fetch<{
        categories: AdminCategory[];
      }>("/admin/category-list");

      return categories.map((category) => ({
        ...category,
        name: cleanName(category.name),
      }));
    },
    // Changes to products change the counts
    staleTime: 0,
  });

export const useSaveCategoryOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminSaveCategoryOrderType) =>
      sdk.client.fetch("/admin/category-list", { method: "POST", body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CATEGORIES }),
  });
};

export type CategoryDetails = {
  id: string;
  name: string;
  store_url: string | null;
};

/** What the page of a category shows and the category tree doesn't have. */
export const useCategoryDetails = (id: string) =>
  useQuery({
    queryKey: [...CATEGORIES, "detail", id, "page"],
    queryFn: () =>
      sdk.client.fetch<{ category: CategoryDetails }>(
        `/admin/category-list/${id}`
      ),
    staleTime: 0,
  });

/** Saves the whole page of a category. */
export const useUpdateCategory = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminUpdateCategoryType) =>
      sdk.client.fetch<{ category: CategoryDetails }>(
        `/admin/category-list/${id}`,
        { method: "POST", body: input }
      ),
    onSuccess: () =>
      Promise.all(
        // Products show their categories
        [CATEGORIES, ["products"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      ),
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => sdk.admin.productCategory.delete(id),
    onSuccess: (_, id) =>
      Promise.all(
        // Products show their categories
        [CATEGORIES, ["products"]].map((queryKey) =>
          queryClient.invalidateQueries({
            queryKey,
            // Its own page is still open, and would fail to load it again
            predicate: (query) => !query.queryKey.includes(id),
          })
        )
      ),
  });
};
