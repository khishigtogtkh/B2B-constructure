import { HttpTypes } from "@medusajs/types"

/** Where an order stands, from the customer's point of view. */
export const getOrderStatus = (
  order: Pick<
    HttpTypes.StoreOrder,
    "status" | "payment_status" | "fulfillment_status"
  >
): { label: string; color: "grey" | "green" | "blue" | "orange" } => {
  if (order.status === "canceled") {
    return { label: "Цуцалсан", color: "grey" }
  }

  if (order.fulfillment_status === "delivered") {
    return { label: "Олгосон", color: "green" }
  }

  if (order.payment_status === "captured") {
    return { label: "Төлсөн, бэлтгэж байна", color: "blue" }
  }

  return { label: "Төлбөр хүлээгдэж байна", color: "orange" }
}
