import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { updateCompaniesWorkflow } from "../../../../workflows/company/workflows/";
import {
  StoreGetCompanyParamsType,
  StoreUpdateCompanyType,
} from "../validators";

export const GET = async (
  req: MedusaRequest<StoreGetCompanyParamsType>,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { id } = req.params;

  const { data } = await query.graph(
    {
      entity: "companies",
      fields: req.queryConfig.fields,
      filters: { id },
    },
    { throwIfKeyNotFound: true }
  );

  res.json({ company: data[0] });
};

export const POST = async (
  req: MedusaRequest<StoreUpdateCompanyType>,
  res: MedusaResponse
) => {
  const { id } = req.params;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const number = req.validatedBody.registration_number;

  if (number) {
    const {
      data: [current],
    } = await query.graph(
      { entity: "companies", fields: ["registration_number"], filters: { id } },
      { throwIfKeyNotFound: true }
    );

    if (current.registration_number && current.registration_number !== number) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Регистрийн дугаарыг өөрчлөх бол борлуулагчтай холбогдоно уу."
      );
    }
  }

  await updateCompaniesWorkflow.run({
    input: {
      ...req.validatedBody,
      id,
    },
    container: req.scope,
  });

  const {
    data: [company],
  } = await query.graph(
    {
      entity: "companies",
      fields: req.queryConfig.fields,
      filters: { id },
    },
    { throwIfKeyNotFound: true }
  );

  res.json({ company });
};
