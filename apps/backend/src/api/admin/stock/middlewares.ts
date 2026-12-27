import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminUpdateStock } from "./validators";

export const adminStockMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/admin/stock/:id",
    middlewares: [validateAndTransformBody(AdminUpdateStock)],
  },
];
