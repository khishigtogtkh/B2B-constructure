import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { placeOrderWorkflow } from "../../../../../workflows/order/workflows/place-order";
import { StorePlaceOrderType } from "../../validators";

export const POST = async (
  req: AuthenticatedMedusaRequest<StorePlaceOrderType>,
  res: MedusaResponse
) => {
  const { result } = await placeOrderWorkflow(req.scope).run({
    input: {
      cart_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      notes: req.validatedBody.notes,
    },
  });

  res.json({ order: { id: result.id } });
};
