import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminSaveCategoryOrder, AdminUpdateCategory } from "./validators";

export const adminCategoryListMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/admin/category-list",
    middlewares: [validateAndTransformBody(AdminSaveCategoryOrder)],
  },
  {
    method: ["POST"],
    matcher: "/admin/category-list/:id",
    middlewares: [validateAndTransformBody(AdminUpdateCategory)],
  },
];
