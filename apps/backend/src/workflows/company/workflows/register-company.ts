import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { ModuleCreateCompany } from "../../../types";
import { createEmployeesWorkflow } from "../../employee/workflows/create-employees";
import { validateCustomerHasNoCompanyStep } from "../steps";
import { createCompaniesWorkflow } from "./create-companies";

type RegisterCompanyInput = {
  customer_id: string;
  company: ModuleCreateCompany;
};

/**
 * Creates a company with the customer as its admin. If any part fails, none of
 * it is kept, so the customer can sign up again.
 */
export const registerCompanyWorkflow = createWorkflow(
  "register-company",
  function (input: RegisterCompanyInput) {
    validateCustomerHasNoCompanyStep({ customer_id: input.customer_id });

    const companies = createCompaniesWorkflow.runAsStep({
      input: transform(input, ({ company }) => [company]),
    });

    const employeeInput = transform(
      { input, companies },
      ({ input, companies }) => ({
        employeeData: {
          customer_id: input.customer_id,
          company_id: companies[0].id,
          is_admin: true,
          spending_limit: 0,
        },
        customerId: input.customer_id,
      })
    );

    createEmployeesWorkflow.runAsStep({ input: employeeInput });

    return new WorkflowResponse(
      transform(companies, (companies) => companies[0])
    );
  }
);
