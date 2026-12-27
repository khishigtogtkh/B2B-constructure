import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types";
import { OrderPage } from "../components/orders/order-page";

// Another order starts over, rather than keep what was being filled in
const OrderDetailsWidget = ({ data }: DetailWidgetProps<AdminOrder>) => (
  <OrderPage key={data.id} order={data} />
);

export const config = defineWidgetConfig({
  id: "order-details",
  zone: "order.details.before",
});

export default OrderDetailsWidget;
