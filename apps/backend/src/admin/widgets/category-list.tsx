import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { CategoriesTable } from "../components/categories/categories-table";

const CategoryListWidget = () => <CategoriesTable />;

export const config = defineWidgetConfig({
  id: "category-list",
  zone: "product_category.list.before",
});

export default CategoryListWidget;
