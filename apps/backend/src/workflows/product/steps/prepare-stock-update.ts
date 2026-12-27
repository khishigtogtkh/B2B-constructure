import { MedusaError } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { getStockItem } from "../get-stock-item";
import { resolveSkus } from "../material-context";

export type UpdateStockInput = {
  id: string;
  sku?: string;
  stock?: number;
  /** What the stock was when the admin started to change it. */
  previous_stock?: number;
};

const refuse = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message);

/** Checks the changes against what is saved now, before any is made. */
export const prepareStockUpdateStep = createStep(
  "prepare-stock-update",
  async (input: UpdateStockInput, { container }) => {
    const item = await getStockItem(input.id, container);
    const { stock } = input;
    const sku = input.sku?.trim();
    const isStockChanged = stock !== undefined && stock !== item.stock;
    const isSkuChanged = Boolean(sku) && sku !== item.sku;

    if (isStockChanged && input.previous_stock !== item.stock) {
      throw refuse(
        `Үлдэгдэл энэ хооронд ${item.stock} болсон байна. Хуудсаа дахин ачаалж засна уу.`
      );
    }

    if (isStockChanged && stock < item.reserved) {
      throw refuse(
        `${item.reserved} ширхэгийг захиалсан тул агуулахын тоо түүнээс бага байж болохгүй.`
      );
    }

    if (isSkuChanged) {
      await resolveSkus("", [{ value: "", sku }], container);
    }

    const level = {
      inventory_item_id: item.id,
      location_id: item.location.id,
      stocked_quantity: stock ?? 0,
    };

    return new StepResponse({
      items: isSkuChanged ? [{ id: item.id, sku }] : [],
      // The product's page shows the same code. A set has a code of its own
      variants:
        isSkuChanged && item.variants.length === 1
          ? [{ id: item.variants[0].id, sku }]
          : [],
      updated_levels: isStockChanged && item.has_stock_level ? [level] : [],
      // The warehouse has never had it
      added_levels: isStockChanged && !item.has_stock_level ? [level] : [],
    });
  }
);
