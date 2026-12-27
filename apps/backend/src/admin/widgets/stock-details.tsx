import { defineWidgetConfig } from "@medusajs/admin-sdk";
import {
  AdminInventoryItem,
  DetailWidgetProps,
} from "@medusajs/framework/types";
import { StockPage } from "../components/stock/stock-page";

// Another item starts over, rather than keep what was being changed
const StockDetailsWidget = ({
  data,
}: DetailWidgetProps<AdminInventoryItem>) => (
  <StockPage key={data.id} id={data.id} />
);

export const config = defineWidgetConfig({
  id: "stock-details",
  zone: "inventory_item.details.before",
});

export default StockDetailsWidget;
