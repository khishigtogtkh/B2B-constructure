import { useQueryGraphStep } from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  createOrderNoteStep,
  CreateOrderNoteInput,
} from "../steps/create-order-note";

/** Adds a note about an order that only the staff can see. */
export const createOrderNoteWorkflow = createWorkflow(
  "create-order-note",
  function (input: CreateOrderNoteInput) {
    // Refuses an order that doesn't exist
    useQueryGraphStep({
      entity: "order",
      fields: ["id"],
      filters: { id: input.order_id },
      options: { throwIfKeyNotFound: true },
    });

    return new WorkflowResponse(createOrderNoteStep(input));
  }
);
