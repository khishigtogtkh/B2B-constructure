import {
  createInventoryLevelsWorkflow,
  updateInventoryItemsWorkflow,
  updateInventoryLevelsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { prepareStockUpdateStep, UpdateStockInput } from "../steps";

/**
 * Saves the code and the stock of one variant from its page in the warehouse.
 * If any part fails, none is kept.
 */
export const updateStockWorkflow = createWorkflow(
  "update-stock",
  function (input: UpdateStockInput) {
    const changes = prepareStockUpdateStep(input);

    when("item-code-changed", changes, ({ items }) => items.length > 0).then(
      () => {
        updateInventoryItemsWorkflow.runAsStep({
          input: { updates: changes.items },
        });
      }
    );

    when(
      "variant-code-changed",
      changes,
      ({ variants }) => variants.length > 0
    ).then(() => {
      updateProductVariantsWorkflow.runAsStep({
        input: { product_variants: changes.variants },
      });
    });

    when(
      "stock-changed",
      changes,
      ({ updated_levels }) => updated_levels.length > 0
    ).then(() => {
      updateInventoryLevelsWorkflow.runAsStep({
        input: { updates: changes.updated_levels },
      });
    });

    when(
      "stock-added",
      changes,
      ({ added_levels }) => added_levels.length > 0
    ).then(() => {
      createInventoryLevelsWorkflow.runAsStep({
        input: { inventory_levels: changes.added_levels },
      });
    });

    return new WorkflowResponse(input.id);
  }
);
