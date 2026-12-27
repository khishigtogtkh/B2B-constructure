import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminCreateOrderNote } from "./validators";

export const adminOrdersMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/admin/orders/:id/internal-notes",
    middlewares: [validateAndTransformBody(AdminCreateOrderNote)],
  },
];
