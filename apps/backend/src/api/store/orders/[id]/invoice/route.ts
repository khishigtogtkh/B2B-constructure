import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { getInvoice } from "../../../../../utils/invoice/get-invoice";
import { sendInvoice } from "../../../../../utils/invoice/send-invoice";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const invoice = await getInvoice(
    { order_id: req.params.id, customer_id: req.auth_context.actor_id },
    req.scope
  );

  await sendInvoice(invoice, res);
};
