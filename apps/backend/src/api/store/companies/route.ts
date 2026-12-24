import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { registerCompanyWorkflow } from "../../../workflows/company/workflows";
import { StoreCreateCompanyType } from "./validators";

/** Registers the logged in customer's company, with them as its admin. */
export const POST = async (
  req: AuthenticatedMedusaRequest<StoreCreateCompanyType>,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const { result: createdCompany } = await registerCompanyWorkflow(
    req.scope
  ).run({
    input: {
      customer_id: req.auth_context.actor_id,
      company: {
        ...req.validatedBody,
        currency_code: "mnt",
        country: "mn",
      },
    },
  });

  const {
    data: [company],
  } = await query.graph(
    {
      entity: "companies",
      fields: req.queryConfig.fields,
      filters: { id: createdCompany.id },
    },
    { throwIfKeyNotFound: true }
  );

  res.json({ company });
};
