import { z } from "@medusajs/framework/zod";

/** A Mongolian legal entity's registration number: 7 digits. */
export const RegistrationNumber = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(
    z.string().regex(/^\d{7}$/, "Регистрийн дугаар 7 оронтой тоо байх ёстой")
  );
