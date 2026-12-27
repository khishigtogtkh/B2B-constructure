import { createProductsWorkflow } from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { CreateMaterialInput, prepareMaterialStep } from "../steps";
import { setOpeningStockWorkflow } from "./set-opening-stock";

/**
 * Creates a product that customers can order right away: with its prices,
 * stock, sales channel and pickup. If any part fails, none of it is kept.
 */
export const createMaterialWorkflow = createWorkflow(
  "create-material",
  function (input: CreateMaterialInput) {
    const material = prepareMaterialStep(input);

    const products = createProductsWorkflow.runAsStep({
      input: transform(material, ({ product }) => ({ products: [product] })),
    });

    setOpeningStockWorkflow.runAsStep({
      input: transform(material, ({ location_id, stock }) => ({
        location_id,
        stock,
      })),
    });

    return new WorkflowResponse(transform(products, ([product]) => product));
  }
);
