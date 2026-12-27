import { z } from "@medusajs/framework/zod";

export type AdminSaveCategoryOrderType = z.infer<typeof AdminSaveCategoryOrder>;
export const AdminSaveCategoryOrder = z
  .object({
    /** Every category, in order. A parent comes before its sub-categories. */
    categories: z
      .array(
        z
          .object({
            id: z.string(),
            parent_category_id: z.string().nullable(),
          })
          .strict()
      )
      .min(1)
      .max(5000),
  })
  .strict();

export type AdminUpdateCategoryType = z.infer<typeof AdminUpdateCategory>;
export const AdminUpdateCategory = z
  .object({
    name: z.string().trim().min(1, "Ангиллын нэрээ бичнэ үү.").max(200),
    is_visible: z.boolean(),
    parent_category_id: z.string().nullable(),
    add_product_ids: z.array(z.string()).max(1000).default([]),
    remove_product_ids: z.array(z.string()).max(1000).default([]),
    /** Everything under it, in order. Left as it is when not given. */
    descendants: z
      .array(
        z
          .object({
            /** Any unique text for a new one, which has a name too. */
            id: z.string(),
            parent_id: z.string(),
            name: z.string().trim().min(1).max(200).optional(),
          })
          .strict()
      )
      .max(1000)
      .optional(),
  })
  .strict();
