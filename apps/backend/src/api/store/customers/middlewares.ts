import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { StoreChangePassword } from "./validators";

// Only customers who are logged in get here, Barilga checks it for all of
// /store/customers/me.
export const storeCustomersMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/customers/me/password",
    middlewares: [validateAndTransformBody(StoreChangePassword)],
  },
];
