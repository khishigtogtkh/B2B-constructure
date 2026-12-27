import { z } from "@medusajs/framework/zod";

const Specs = z
  .array(
    z
      .object({
        name: z.string().trim().min(1).max(100),
        value: z.string().trim().min(1).max(500),
      })
      .strict()
  )
  .max(50);

export type AdminCreateMaterialType = z.infer<typeof AdminCreateMaterial>;
export const AdminCreateMaterial = z
  .object({
    title: z.string().trim().min(1, "Барааны нэрээ бичнэ үү.").max(200),
    category_ids: z.array(z.string()).default([]),
    description: z.string().max(5000).optional(),
    image_url: z.string().url().optional(),
    publish: z.boolean(),
    specs: Specs.default([]),
    variants: z
      .array(
        z
          .object({
            name: z.string().max(100),
            price: z.number().positive("Үнээ бичнэ үү."),
            stock: z.number().int().min(0).default(0),
            sku: z.string().max(100).optional(),
          })
          .strict()
      )
      .min(1)
      .max(100),
  })
  .strict()
  .refine(
    ({ variants }) =>
      variants.length === 1 || variants.every(({ name }) => name.trim()),
    { message: "Хувилбар бүрийн нэрийг бичнэ үү.", path: ["variants"] }
  );

export type AdminUpdateMaterialType = z.infer<typeof AdminUpdateMaterial>;
export const AdminUpdateMaterial = z
  .object({
    title: z.string().trim().min(1, "Барааны нэрээ бичнэ үү.").max(200),
    description: z.string().max(5000),
    publish: z.boolean(),
    category_ids: z.array(z.string()).max(50),
    images: z
      .array(z.object({ id: z.string().optional(), url: z.string().url() }))
      .max(50),
    specs: Specs,
    variants: z
      .array(
        z
          .object({
            id: z.string().optional(),
            name: z.string().max(100),
            price: z.number().positive("Үнээ бичнэ үү."),
            sku: z.string().max(100).optional(),
            stock: z.number().int().min(0).optional(),
            previous_stock: z.number().optional(),
          })
          .strict()
      )
      .min(1)
      .max(100),
  })
  .strict();

/** The category filter's value for products without a category. */
export const NO_CATEGORY = "none";

export type AdminGetMaterialsType = z.infer<typeof AdminGetMaterials>;
export const AdminGetMaterials = z.object({
  q: z.string().max(200).default(""),
  category_id: z.string().max(100).optional(),
  status: z.enum(["draft", "published"]).optional(),
  order: z.enum(["new", "title", "stock"]).default("new"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
