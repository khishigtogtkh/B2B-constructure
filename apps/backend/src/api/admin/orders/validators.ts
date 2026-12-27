import { z } from "@medusajs/framework/zod";

export type AdminCreateOrderNoteType = z.infer<typeof AdminCreateOrderNote>;
export const AdminCreateOrderNote = z
  .object({
    text: z.string().trim().min(1, "Тэмдэглэлээ бичнэ үү.").max(2000),
  })
  .strict();
