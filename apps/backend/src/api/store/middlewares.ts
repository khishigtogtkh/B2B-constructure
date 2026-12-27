import { MiddlewareRoute } from "@medusajs/medusa";
import { quotesAndApprovalsMiddlewares } from "../middlewares/ensure-quotes-and-approvals-enabled";
import { storeApprovalsMiddlewares } from "./approvals/middlewares";
import { storeCartsMiddlewares } from "./carts/middlewares";
import { storeCompaniesMiddlewares } from "./companies/middlewares";
import { storeCustomersMiddlewares } from "./customers/middlewares";
import { storeFreeShippingMiddlewares } from "./free-shipping/middlewares";
import { storeOrdersMiddlewares } from "./orders/middlewares";
import { storeQuotesMiddlewares } from "./quotes/middlewares";
import { storeSearchMiddlewares } from "./search/middlewares";
import { storeSignUpMiddlewares } from "./sign-up/middlewares";

export const storeMiddlewares: MiddlewareRoute[] = [
  ...quotesAndApprovalsMiddlewares,
  ...storeCartsMiddlewares,
  ...storeCompaniesMiddlewares,
  ...storeOrdersMiddlewares,
  ...storeQuotesMiddlewares,
  ...storeFreeShippingMiddlewares,
  ...storeApprovalsMiddlewares,
  ...storeSearchMiddlewares,
  ...storeCustomersMiddlewares,
  ...storeSignUpMiddlewares,
];
