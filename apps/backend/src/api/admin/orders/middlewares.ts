import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { ensureOrderIsPaid } from "../../middlewares/ensure-order-is-paid";
import { AdminCreateOrderNote } from "./validators";

export const adminOrdersMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/admin/orders/:id/internal-notes",
    middlewares: [validateAndTransformBody(AdminCreateOrderNote)],
  },
  // Every way to record that the goods have left
  ...[
    "/admin/orders/:id/fulfillments/:fulfillment_id/mark-as-delivered",
    "/admin/orders/:id/fulfillments/:fulfillment_id/shipments",
    "/admin/fulfillments/:id/shipment",
  ].map(
    (matcher): MiddlewareRoute => ({
      method: ["POST"],
      matcher,
      middlewares: [ensureOrderIsPaid],
    })
  ),
];
