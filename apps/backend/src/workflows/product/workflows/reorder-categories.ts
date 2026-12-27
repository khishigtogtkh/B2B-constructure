import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { ReorderCategoriesInput, reorderCategoriesStep } from "../steps";

/** Saves the order the categories are shown in, and what they are under. */
export const reorderCategoriesWorkflow = createWorkflow(
  "reorder-categories",
  function (input: ReorderCategoriesInput) {
    return new WorkflowResponse(reorderCategoriesStep(input));
  }
);
