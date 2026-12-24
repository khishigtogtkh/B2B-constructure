import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep } from "@medusajs/framework/workflows-sdk";

export const validateCustomerHasNoCompanyStep = createStep(
  "validate-customer-has-no-company",
  async (input: { customer_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [customer],
    } = await query.graph(
      {
        entity: "customer",
        fields: ["id", "employee.id"],
        filters: { id: input.customer_id },
      },
      { throwIfKeyNotFound: true }
    );

    if (customer.employee?.id) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Та аль хэдийн байгууллагад бүртгэлтэй байна"
      );
    }
  }
);
