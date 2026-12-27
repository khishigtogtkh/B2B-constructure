import type {
  AdminOrder,
  AdminOrderFulfillment,
  AdminPayment,
} from "@medusajs/framework/types";
import type { InvoiceDetails } from "../../../utils/invoice/details";
import { isPaidFor } from "../../../utils/payment-status";

export type OrderTab = "order" | "payment" | "prepare" | "handover";

/** The dashboard loads these too, but its types leave them out. */
export type Fulfillment = AdminOrderFulfillment & {
  created_at: string;
  items: { id: string; line_item_id: string; quantity: number }[];
};

export type OrderItem = {
  id: string;
  name: string;
  variant: string;
  sku: string;
  thumbnail: string | null;
  unit_price: number;
  quantity: number;
  prepared: number;
  handed_over: number;
  requires_shipping: boolean;
};

const PAID = ["captured", "refunded", "partially_refunded"];

/** What an order's page shows, worked out from the order. */
export const readOrder = (order: AdminOrder) => {
  const invoice = order.metadata?.invoice as InvoiceDetails | undefined;
  const items = order.items.map((item): OrderItem => ({
    id: item.id,
    name: item.product_title ?? item.title,
    variant: item.variant_title ?? "",
    sku: item.variant_sku ?? "",
    thumbnail: item.thumbnail,
    unit_price: item.unit_price,
    quantity: item.quantity,
    prepared: item.detail.fulfilled_quantity,
    handed_over: item.detail.delivered_quantity,
    requires_shipping: item.requires_shipping,
  }));
  const fulfillments = [...((order.fulfillments ?? []) as Fulfillment[])]
    .filter(({ canceled_at }) => !canceled_at)
    .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  const payments: AdminPayment[] = (order.payment_collections ?? []).flatMap(
    ({ payments }) => payments ?? []
  );

  const isCanceled = order.status === "canceled";
  const isPaid = PAID.includes(order.payment_status);
  const isPrepared = items.every((item) => item.prepared >= item.quantity);
  const isHandedOver = items.every((item) => item.handed_over >= item.quantity);
  const next: { tab: OrderTab; label: string } | null = isCanceled
    ? null
    : !isPaid
    ? { tab: "payment", label: "Төлбөр шалгах" }
    : !isPrepared
    ? { tab: "prepare", label: "Бараа гаргах" }
    : !isHandedOver
    ? { tab: "handover", label: "Хүлээлгэж өгөх" }
    : null;

  return {
    invoice,
    // Canceling a paid order takes what was refunded off its total
    total: order.total + Number(order.credit_line_total ?? 0),
    number: `INV-${order.display_id}`,
    items,
    fulfillments,
    payments,
    /** Not marked as paid yet. */
    openPayment: payments.find(
      ({ captured_at, canceled_at }) => !captured_at && !canceled_at
    ),
    paidAt: payments.find(({ captured_at }) => captured_at)?.captured_at,
    isCanceled,
    isPaid,
    /** The server refuses to hand over the goods without it. */
    canHandOver: isPaidFor(order.payment_status),
    isPrepared,
    isHandedOver,
    isOverdue: Boolean(
      invoice &&
        !isPaid &&
        !isCanceled &&
        new Date(invoice.due_at) < new Date()
    ),
    next,
  };
};

export type OrderState = ReturnType<typeof readOrder>;

const DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ulaanbaatar",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDate = (value: string | Date) =>
  DATE.format(new Date(value)).replace(/-/g, ".");

export const formatDateTime = (value: string | Date) =>
  `${formatDate(value)} ${TIME.format(new Date(value))}`;
