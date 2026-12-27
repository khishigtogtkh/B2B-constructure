import { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";

/**
 * The company a customer orders for. Orders are invoiced to it, so everything
 * an invoice shows about the buyer has to be filled in.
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

  const missing = Object.entries({
    "регистрийн дугаар": company.registration_number,
    "байгууллагын нэр": company.name,
    "хот, аймаг": company.city,
    хаяг: company.address,
    утас: company.phone || customer.phone,
    "холбоо барих хүний нэр": customer.first_name || customer.last_name,
  })
    .filter(([, value]) => !value?.trim())
    .map(([label]) => label);

  if (missing.length) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Захиалахын тулд дараахыг бөглөнө үү: ${missing.join(", ")}.`
    );
  }

  return { customer, company };
};
