import { z } from "@medusajs/framework/zod";

/** A Mongolian phone number: 8 digits, kept without spaces or +976. */
export const PhoneNumber = z
  .string()
  .transform((value) =>
    value.replace(/[\s-]/g, "").replace(/^\+?976(?=\d{8}$)/, "")
  )
  .pipe(z.string().regex(/^\d{8}$/, "Утасны дугаар 8 оронтой тоо байх ёстой"));
