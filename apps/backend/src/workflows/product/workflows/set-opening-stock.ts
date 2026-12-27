import {
  createInventoryLevelsWorkflow,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";

type SetOpeningStockInput = {
  location_id: string;
  stock: { sku: string; quantity: number }[];
};

/** Records how much of newly created variants the warehouse has. */
export const setOpeningStockWorkflow = createWorkflow(
  "set-opening-stock",
  function (input: SetOpeningStockInput) {
    const { data: items } = useQueryGraphStep({
      entity: "inventory_item",
      fields: ["id", "sku"],
      filters: {
        sku: transform(input, ({ stock }) => stock.map(({ sku }) => sku)),
      },
    });

    const levels = createInventoryLevelsWorkflow.runAsStep({
      input: transform({ input, items }, ({ input, items }) => ({
        inventory_levels: items.map((item) => ({
          inventory_item_id: item.id,
          location_id: input.location_id,
          stocked_quantity:
            input.stock.find(({ sku }) => sku === item.sku)?.quantity ?? 0,
        })),
      })),
    });

    return new WorkflowResponse(levels);
  }
);
