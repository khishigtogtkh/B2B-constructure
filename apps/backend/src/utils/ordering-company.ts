import { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";

/**
 * The company a customer orders for. Orders are invoiced to it, so it has to
 * exist and have a registration number.
 */
export const getOrderingCompany = async (
  customerId: string | null | undefined,
  container: MedusaContainer
) => {
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Захиалахын тулд байгууллагын эрхээр нэвтэрнэ үү."
    );
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [customer],
  } = await query.graph({
    entity: "customer",
    fields: [
      "id",
      "email",
      "first_name",
      "last_name",
      "phone",
      "employee.id",
      "employee.company.*",
    ],
    filters: { id: customerId },
  });
  const company = customer?.employee?.company;

  if (!company) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Захиалахын тулд байгууллагаа бүртгүүлнэ үү."
    );
  }

  if (!company.registration_number) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Байгууллагын регистрийн дугаар бүртгэгдээгүй байна. Борлуулагчтай холбогдоно уу."
    );
  }

  return { customer, company };
};
