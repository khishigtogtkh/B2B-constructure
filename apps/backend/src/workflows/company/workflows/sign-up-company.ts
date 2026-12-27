import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows";
import { ModuleCreateCompany } from "../../../types";
import { registerCompanyWorkflow } from "./register-company";

type SignUpCompanyInput = {
  auth_identity_id: string;
  customer: { email: string; first_name: string; phone: string };
  company: ModuleCreateCompany;
};

/** Creates a customer together with the company they order for, or neither. */
export const signUpCompanyWorkflow = createWorkflow(
  "sign-up-company",
  function (input: SignUpCompanyInput) {
    const customer = createCustomerAccountWorkflow.runAsStep({
      input: transform(input, ({ auth_identity_id, customer }) => ({
        authIdentityId: auth_identity_id,
        customerData: customer,
      })),
    });

    const company = registerCompanyWorkflow.runAsStep({
      input: transform({ input, customer }, ({ input, customer }) => ({
        customer_id: customer.id,
        company: input.company,
      })),
    });

    return new WorkflowResponse(company);
  }
);
