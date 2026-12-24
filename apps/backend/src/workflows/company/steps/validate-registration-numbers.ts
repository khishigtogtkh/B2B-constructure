import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep } from "@medusajs/framework/workflows-sdk";

type ValidateRegistrationNumbersInput = {
  id?: string;
  registration_number?: string | null;
}[];

/**
 * Gives a readable error for a number that's already taken. The unique index
 * still covers requests that run at the same time.
 */
export const validateRegistrationNumbersStep = createStep(
  "validate-registration-numbers",
  async (input: ValidateRegistrationNumbersInput, { container }) => {
    const numbers = input.flatMap(({ registration_number }) =>
      registration_number ? [registration_number] : []
    );

    if (!numbers.length) {
      return;
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const { data: companies } = await query.graph({
      entity: "company",
      fields: ["id", "registration_number"],
      filters: { registration_number: numbers },
    });

    const taken = companies.find((company) =>
      input.some(
        ({ id, registration_number }) =>
          registration_number === company.registration_number &&
          id !== company.id
      )
    );

    if (taken) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `${taken.registration_number} регистртэй байгууллага бүртгэлтэй байна`
      );
    }
  }
);
