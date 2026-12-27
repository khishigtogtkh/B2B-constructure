import { MiddlewareRoute } from "@medusajs/medusa";
import { adminCategoryListMiddlewares } from "./category-list/middlewares";
import { adminCompaniesMiddlewares } from "./companies/middlewares";
import { adminMaterialsMiddlewares } from "./materials/middlewares";
import { adminOrdersMiddlewares } from "./orders/middlewares";
import { adminQuotesMiddlewares } from "./quotes/middlewares";
import { adminApprovalsMiddlewares } from "./approvals/middlewares";
import { adminStockMiddlewares } from "./stock/middlewares";

export const adminMiddlewares: MiddlewareRoute[] = [
  ...adminCategoryListMiddlewares,
  ...adminCompaniesMiddlewares,
  ...adminMaterialsMiddlewares,
  ...adminOrdersMiddlewares,
  ...adminQuotesMiddlewares,
  ...adminApprovalsMiddlewares,
  ...adminStockMiddlewares,
];
