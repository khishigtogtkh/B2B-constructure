import {
  createProductVariantsWorkflow,
  deleteProductOptionValuesWorkflow,
  deleteProductVariantsWorkflow,
  setProductProductOptionsWorkflow,
  updateInventoryItemsWorkflow,
  updateInventoryLevelsWorkflow,
  updateProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  prepareMaterialUpdateStep,
  renameOptionValuesStep,
  UpdateMaterialInput,
} from "../steps";
import { setOpeningStockWorkflow } from "./set-opening-stock";

/** Used twice, so each needs a name. Its types leave that out. */
const setProductOptions = setProductProductOptionsWorkflow as unknown as {
  runAsStep: (step: { input: unknown }) => {
    config: (config: { name: string }) => void;
  };
};

/**
 * Saves everything on a product's page at once: its details, and the names,
 * codes, prices and stock of its variants. If any part fails, none is kept.
 */
export const updateMaterialWorkflow = createWorkflow(
  "update-material",
  function (input: UpdateMaterialInput) {
    const changes = prepareMaterialUpdateStep(input);

    updateProductsWorkflow.runAsStep({
      input: transform(changes, ({ product }) => ({ products: [product] })),
    });

    when(
      "variants-removed",
      changes,
      ({ removed_variant_ids }) => removed_variant_ids.length > 0
    ).then(() => {
      deleteProductVariantsWorkflow.runAsStep({
        input: { ids: changes.removed_variant_ids },
      });
    });

    when(
      "option-values-renamed",
      changes,
      ({ option_updates }) => !!option_updates?.renamed.length
    ).then(() => {
      renameOptionValuesStep(
        transform(changes, ({ option_updates }) => ({
          option_id: option_updates!.option_id,
          values: option_updates!.renamed,
        }))
      );
    });

    when(
      "variants-kept",
      changes,
      ({ updated_variants }) => updated_variants.length > 0
    ).then(() => {
      updateProductVariantsWorkflow.runAsStep({
        input: transform(changes, ({ updated_variants }) => ({
          product_variants: updated_variants,
        })),
      });
    });

    when(
      "items-changed",
      changes,
      ({ updated_items }) => updated_items.length > 0
    ).then(() => {
      updateInventoryItemsWorkflow.runAsStep({
        input: transform(changes, ({ updated_items }) => ({
          updates: updated_items,
        })),
      });
    });

    when(
      "variants-added",
      changes,
      ({ added_variants }) => added_variants.length > 0
    ).then(() => {
      setProductOptions
        .runAsStep({
          input: transform(changes, ({ option_updates }) => ({
            product_id: option_updates!.product_id,
            update: [
              {
                product_option_id: option_updates!.option_id,
                add: option_updates!.added.map((value) => ({ value })),
              },
            ],
          })),
        })
        .config({ name: "link-option-values" });

      createProductVariantsWorkflow.runAsStep({
        input: transform(changes, ({ added_variants }) => ({
          product_variants: added_variants,
        })),
      });
    });

    when(
      "stock-changed",
      changes,
      ({ updated_levels }) => updated_levels.length > 0
    ).then(() => {
      updateInventoryLevelsWorkflow.runAsStep({
        input: transform(changes, ({ updated_levels }) => ({
          updates: updated_levels,
        })),
      });
    });

    when(
      "stock-added",
      changes,
      ({ opening_stock }) => opening_stock.length > 0
    ).then(() => {
      setOpeningStockWorkflow.runAsStep({
        input: transform(changes, ({ location_id, opening_stock }) => ({
          location_id,
          stock: opening_stock,
        })),
      });
    });

    // Last, as undoing it doesn't give a restored variant its option back
    when(
      "option-values-removed",
      changes,
      ({ option_updates }) => !!option_updates?.removed.length
    ).then(() => {
      setProductOptions
        .runAsStep({
          input: transform(changes, ({ option_updates }) => ({
            product_id: option_updates!.product_id,
            update: [
              {
                product_option_id: option_updates!.option_id,
                remove: option_updates!.removed,
              },
            ],
          })),
        })
        .config({ name: "unlink-option-values" });

      deleteProductOptionValuesWorkflow.runAsStep({
        input: transform(changes, ({ option_updates }) => ({
          ids: option_updates!.removed,
        })),
      });
    });

    return new WorkflowResponse(input.id);
  }
);
