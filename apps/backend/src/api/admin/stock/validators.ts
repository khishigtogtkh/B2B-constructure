import { z } from "@medusajs/framework/zod";

export type AdminUpdateStockType = z.infer<typeof AdminUpdateStock>;
export const AdminUpdateStock = z
  .object({
    sku: z.string().max(100).optional(),
    stock: z.number().int().min(0).optional(),
    previous_stock: z.number().optional(),
  })
  .strict();
