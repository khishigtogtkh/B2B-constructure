import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { ModuleUpdateCompany } from "../../../types";
import { updateCompaniesStep, validateRegistrationNumbersStep } from "../steps";

export const updateCompaniesWorkflow = createWorkflow(
  "update-companies",
  function (input: ModuleUpdateCompany) {
    validateRegistrationNumbersStep(transform(input, (input) => [input]));

    return new WorkflowResponse(updateCompaniesStep(input));
  }
);
