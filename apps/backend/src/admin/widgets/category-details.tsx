import { defineWidgetConfig } from "@medusajs/admin-sdk";
import {
  AdminProductCategory,
  DetailWidgetProps,
} from "@medusajs/framework/types";
import { CategoryPage } from "../components/categories/category-page";

// Another category starts over, rather than keep what was being changed
const CategoryDetailsWidget = ({
  data,
}: DetailWidgetProps<AdminProductCategory>) => (
  <CategoryPage key={data.id} id={data.id} />
);

export const config = defineWidgetConfig({
  id: "category-details",
  zone: "product_category.details.before",
});

export default CategoryDetailsWidget;
