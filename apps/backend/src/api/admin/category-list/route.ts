import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { reorderCategoriesWorkflow } from "../../../workflows/product/workflows";
import { listCategories } from "./list-categories";
import { AdminSaveCategoryOrderType } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  res.json({ categories: await listCategories(req.scope) });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminSaveCategoryOrderType>,
  res: MedusaResponse
) => {
  await reorderCategoriesWorkflow(req.scope).run({ input: req.validatedBody });

  res.json({ categories: await listCategories(req.scope) });
};
