import { model } from "@medusajs/framework/utils";

/**
 * What the staff wrote about an order. Not in the order's metadata, as
 * customers can read that.
 */
export const OrderNote = model
  .define("order_note", {
    id: model.id({ prefix: "ordnote" }).primaryKey(),
    order_id: model.text(),
    text: model.text(),
    created_by: model.text(),
  })
  .indexes([{ on: ["order_id"] }]);
