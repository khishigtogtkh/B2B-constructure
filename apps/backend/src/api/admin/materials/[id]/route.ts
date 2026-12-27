import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import type { MedusaContainer } from "@medusajs/framework/types";
import { getStoreUrl } from "../../../../utils/store-url";
import { getMaterial } from "../../../../workflows/product/get-material";
import { updateMaterialWorkflow } from "../../../../workflows/product/workflows";
import { AdminUpdateMaterialType } from "../validators";

const respond = async (
  id: string,
  container: MedusaContainer,
  res: MedusaResponse
) => {
  const { product, variants, sales_channel_id, has_pickup } = await getMaterial(
    id,
    container
  );
  const images = [...product.images].sort((a, b) => a.rank - b.rank);
  const main = images.find(({ url }) => url === product.thumbnail);

  res.json({
    material: {
      id: product.id,
      title: product.title,
      status: product.status,
      description: product.description ?? "",
      metadata: product.metadata,
      categories: product.categories.map(({ id, name }) => ({ id, name })),
      // The one that stands for the product goes first
      images: [
        ...(main
          ? [{ id: main.id, url: main.url }]
          : product.thumbnail
          ? [{ url: product.thumbnail }]
          : []),
        ...images
          .filter((image) => image !== main)
          .map(({ id, url }) => ({ id, url })),
      ],
      variants: variants.map(({ id, name, sku, price, stock, reserved }) => ({
        id,
        name,
        sku,
        price,
        stock,
        reserved,
      })),
      can_be_picked_up:
        has_pickup &&
        product.sales_channels.some(({ id }) => id === sales_channel_id),
      store_url: getStoreUrl(`/products/${product.handle}`),
    },
  });
};

export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) =>
  respond(req.params.id, req.scope, res);

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateMaterialType>,
  res: MedusaResponse
) => {
  await updateMaterialWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  });

  await respond(req.params.id, req.scope, res);
};
