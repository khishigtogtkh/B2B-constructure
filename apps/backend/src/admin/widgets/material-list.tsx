import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { MaterialsTable } from "../components/materials/materials-table";

const MaterialListWidget = () => <MaterialsTable />;

export const config = defineWidgetConfig({
  id: "material-list",
  zone: "product.list.before",
});

export default MaterialListWidget;
