import {
  batchLinkProductsToCategoryWorkflow,
  createProductCategoriesWorkflow,
  updateProductCategoriesWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  prepareCategoryUpdateStep,
  reorderCategoriesStep,
  UpdateCategoryInput,
} from "../steps";

/**
 * Saves everything on a category's page at once: its details, whether the store
 * shows it, what it is under, its sub-categories and its products. If any part
 * fails, none is kept.
 */
export const updateCategoryWorkflow = createWorkflow(
  "update-category",
  function (input: UpdateCategoryInput) {
    const changes = prepareCategoryUpdateStep(input);

    updateProductCategoriesWorkflow.runAsStep({
      input: { selector: { id: input.id }, update: changes.details },
    });

    when(
      "visibility-changed",
      changes,
      ({ visibility_ids }) => visibility_ids.length > 0
    ).then(() => {
      updateProductCategoriesWorkflow
        .runAsStep({
          input: transform(changes, ({ visibility_ids, visibility }) => ({
            selector: { id: visibility_ids },
            update: visibility,
          })),
        })
        .config({ name: "update-category-visibility" });
    });

    when(
      "sub-categories-added",
      changes,
      ({ added }) => added.length > 0
    ).then(() => {
      createProductCategoriesWorkflow.runAsStep({
        input: { product_categories: changes.added },
      });
    });

    // Also puts the new ones where they belong
    when("categories-moved", changes, ({ order }) => order.length > 0).then(
      () => {
        reorderCategoriesStep({ categories: changes.order });
      }
    );

    when(
      "category-products-changed",
      changes,
      ({ products }) => products.add.length + products.remove.length > 0
    ).then(() => {
      batchLinkProductsToCategoryWorkflow.runAsStep({
        input: changes.products,
      });
    });

    return new WorkflowResponse(input.id);
  }
);
