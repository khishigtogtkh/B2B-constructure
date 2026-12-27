import { z } from "@medusajs/framework/zod";

export type StoreChangePasswordType = z.infer<typeof StoreChangePassword>;
export const StoreChangePassword = z
  .object({ current_password: z.string(), new_password: z.string() })
  .strict();
