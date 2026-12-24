import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { COMPANY_MODULE } from "../../../modules/company";
import { createInvoiceDetails } from "../../../utils/invoice/details";
import { getOrderingCompany } from "../../../utils/ordering-company";

type OrderCompany = { order_id: string; company_id: string };

const toLink = ({ order_id, company_id }: OrderCompany) => ({
  [Modules.ORDER]: { order_id },
  [COMPANY_MODULE]: { company_id },
});

/**
 * Links an order to the company, and keeps the company's details as they were
 * when ordering, so that later changes don't alter the invoice. Does nothing
 * for an order that already has them.
 */
export const attachCompanyToOrderStep = createStep(
  "attach-company-to-order",
  async (input: { order_id: string; customer_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [order],
    } = await query.graph(
      {
        entity: "order",
        fields: ["id", "created_at", "metadata"],
        filters: { id: input.order_id },
      },
      { throwIfKeyNotFound: true }
    );

    if (order.metadata?.invoice) {
      return new StepResponse(undefined, null);
    }

    const { customer, company } = await getOrderingCompany(
      input.customer_id,
      container
    );
    const orderCompany = { order_id: order.id, company_id: company.id };

    await container
      .resolve(ContainerRegistrationKeys.LINK)
      .create(toLink(orderCompany));
    await container.resolve(Modules.ORDER).updateOrders(order.id, {
      metadata: {
        ...order.metadata,
        company_id: company.id,
        invoice: createInvoiceDetails({
          ordered_at: order.created_at,
          customer,
          company,
        }),
      },
    });

    return new StepResponse(undefined, orderCompany);
  },
  async (orderCompany: OrderCompany | null | undefined, { container }) => {
    if (!orderCompany) {
      return;
    }

    await container
      .resolve(ContainerRegistrationKeys.LINK)
      .dismiss(toLink(orderCompany));
  }
);
