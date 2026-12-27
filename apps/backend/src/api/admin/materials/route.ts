import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { createMaterialWorkflow } from "../../../workflows/product/workflows";
import { listMaterials } from "./list-materials";
import { AdminCreateMaterialType, AdminGetMaterials } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = AdminGetMaterials.safeParse(req.query);

  if (!query.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Жагсаалтын шүүлтүүр буруу байна."
    );
  }

  const { materials, count } = await listMaterials(query.data, req.scope);

  res.json({
    materials,
    count,
    offset: query.data.offset,
    limit: query.data.limit,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminCreateMaterialType>,
  res: MedusaResponse
) => {
  const { result: product } = await createMaterialWorkflow(req.scope).run({
    input: req.validatedBody,
  });

  res.json({ product: { id: product.id, title: product.title } });
};
