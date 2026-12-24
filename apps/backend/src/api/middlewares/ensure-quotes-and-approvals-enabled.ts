import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";

/**
 * Quotes and purchase approvals aren't part of the store yet, so their store
 * routes answer 404 unless STORE_QUOTES_APPROVALS_ENABLED is "true". Review
 * their access checks before turning them on: accepting a quote doesn't verify
 * that it belongs to the customer.
 */
const ensureQuotesAndApprovalsEnabled = (
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  if (process.env.STORE_QUOTES_APPROVALS_ENABLED === "true") {
    return next();
  }

  res.status(404).json({ type: "not_found", message: "Not found" });
};

export const quotesAndApprovalsMiddlewares: MiddlewareRoute[] = [
  "/store/quotes*",
  "/store/approvals*",
  "/store/carts/:id/approvals",
  "/store/companies/:id/approval-settings",
].map((matcher) => ({
  method: "ALL",
  matcher,
  middlewares: [ensureQuotesAndApprovalsEnabled],
}));
