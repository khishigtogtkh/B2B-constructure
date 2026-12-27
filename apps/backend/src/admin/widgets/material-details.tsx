import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types";
import { MaterialPage } from "../components/materials/material-page";

// Another product starts over, rather than keep what was being changed
const MaterialDetailsWidget = ({ data }: DetailWidgetProps<AdminProduct>) => (
  <MaterialPage key={data.id} id={data.id} />
);

export const config = defineWidgetConfig({
  id: "material-details",
  zone: "product.details.before",
});

export default MaterialDetailsWidget;
