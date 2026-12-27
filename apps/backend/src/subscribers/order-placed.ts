import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  Modules,
  OrderWorkflowEvents,
} from "@medusajs/framework/utils";
import { getBackendUrl } from "../utils/backend-url";
import type { InvoiceDetails } from "../utils/invoice/details";
import { sendEmail } from "../utils/send-email";
import { getStoreUrl } from "../utils/store-url";

/** Tells the seller about a new order, and the buyer that it was received. */
export default async function orderPlacedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const {
    data: [order],
  } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order",
    fields: ["id", "display_id", "email", "total", "metadata"],
    filters: { id: data.id },
  });
  if (!order) return;

  const buyer = (order.metadata?.invoice as InvoiceDetails | undefined)?.buyer;
  const total = new Intl.NumberFormat("en-US").format(Number(order.total));

  // The bell at the top of the dashboard. The key keeps a retry from adding it
  // twice.
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: "",
    channel: "feed",
    template: "order-placed",
    idempotency_key: `order-placed-${order.id}`,
    data: {
      title: `Шинэ захиалга №${order.display_id}`,
      description: [buyer?.name ?? order.email, `${total} ₮`, buyer?.phone]
        .filter(Boolean)
        .join(" · "),
    },
  });

  if (process.env.ADMIN_EMAIL) {
    await sendEmail(
      {
        to: process.env.ADMIN_EMAIL,
        subject: `Шинэ захиалга №${order.display_id}`,
        link: `${getBackendUrl()}/app/orders/${order.id}`,
      },
      logger
    );
  }

  const orderPage = getStoreUrl(`/account/orders/details/${order.id}`);
  if (order.email && orderPage) {
    await sendEmail(
      {
        to: order.email,
        subject: `Таны захиалга №${order.display_id} бүртгэгдлээ`,
        link: orderPage,
      },
      logger
    );
  }
}

export const config: SubscriberConfig = {
  event: OrderWorkflowEvents.PLACED,
};
