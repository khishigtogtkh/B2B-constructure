import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ORDER_NOTE_MODULE } from "../../../modules/order-note";
import type OrderNoteModuleService from "../../../modules/order-note/service";

export type CreateOrderNoteInput = {
  order_id: string;
  text: string;
  created_by: string;
};

export const createOrderNoteStep = createStep(
  "create-order-note",
  async (input: CreateOrderNoteInput, { container }) => {
    const service =
      container.resolve<OrderNoteModuleService>(ORDER_NOTE_MODULE);
    const note = await service.createOrderNotes(input);

    return new StepResponse(note, note.id);
  },
  async (id, { container }) => {
    if (id) {
      await container
        .resolve<OrderNoteModuleService>(ORDER_NOTE_MODULE)
        .deleteOrderNotes(id);
    }
  }
);
