import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows";
import { isPaidFor } from "../../utils/payment-status";

/**
 * Customers pay before they get the goods, so an order that isn't paid for can't
 * be marked as handed over or sent. Taking its items out of the warehouse is
 * allowed, since that can be undone.
 */
export const ensureOrderIsPaid = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const orderId = req.path.startsWith("/admin/fulfillments/")
    ? await findOrderId(req)
    : req.params.id;

  // Barilga answers for a fulfillment that doesn't exist
  if (!orderId) return next();

  const { result: order } = await getOrderDetailWorkflow(req.scope).run({
    input: { order_id: orderId, fields: ["id", "payment_status"] },
  });

  if (!isPaidFor(order.payment_status)) {
    return next(
      new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        order.payment_status === "refunded"
          ? "Төлбөрийг буцаасан тул барааг олгох боломжгүй."
          : "Төлбөр ороогүй тул барааг олгох боломжгүй."
      )
    );
  }
  return next();
};

const findOrderId = async (req: MedusaRequest) => {
  const {
    data: [link],
  } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order_fulfillment",
    fields: ["order_id"],
    filters: { fulfillment_id: req.params.id },
  });
  return link?.order_id;
};
