import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import type { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getStoreUrl } from "../../../../utils/store-url";
import { updateCategoryWorkflow } from "../../../../workflows/product/workflows";
import { AdminUpdateCategoryType } from "../validators";

const respond = async (
  id: string,
  container: MedusaContainer,
  res: MedusaResponse
) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [category],
  } = await query.graph({
    entity: "product_category",
    filters: { id },
    fields: ["id", "name", "handle"],
  });

  if (!category) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Ангилал олдсонгүй.");
  }

  res.json({
    category: {
      id: category.id,
      name: category.name,
      store_url: getStoreUrl(
        `/categories/${category.handle
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`
      ),
    },
  });
};

export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) =>
  respond(req.params.id, req.scope, res);

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateCategoryType>,
  res: MedusaResponse
) => {
  await updateCategoryWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  });

  await respond(req.params.id, req.scope, res);
};
