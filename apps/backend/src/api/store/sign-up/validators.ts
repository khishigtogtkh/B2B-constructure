import { z } from "@medusajs/framework/zod";
import { StoreCreateCompany } from "../companies/validators";

export type StoreSignUpType = z.infer<typeof StoreSignUp>;
export const StoreSignUp = StoreCreateCompany.extend({
  email: z.string().trim().toLowerCase().email(),
  // Its rules are checked in the route, which has a better message for them
  password: z.string(),
  contact_name: z.string().trim().min(1),
}).strict();
