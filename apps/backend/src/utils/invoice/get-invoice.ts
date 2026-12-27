import { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows";
import { getInvoiceNumber, InvoiceDetails } from "./details";

/** The keys to fill in under Settings → Store → Metadata in the dashboard. */
const SELLER_FIELDS = {
  seller_name: "борлуулагчийн нэр",
  seller_registration_number: "борлуулагчийн регистр",
  seller_address: "борлуулагчийн хаяг",
  seller_phone: "борлуулагчийн утас",
  bank_name: "банкны нэр",
  bank_account_number: "дансны дугаар",
  bank_account_name: "дансны эзэмшигч",
} as const;

export type InvoiceSeller = Record<keyof typeof SELLER_FIELDS, string>;

export type Invoice = {
  number: string;
  ordered_at: string | Date;
  due_at: string;
  is_canceled: boolean;
  currency_code: string;
  seller: InvoiceSeller;
  buyer: InvoiceDetails["buyer"];
  items: {
    sku: string;
    title: string;
    quantity: number;
    unit_price: number;
    total: number;
  }[];
  shipping_total: number;
  discount_total: number;
  total: number;
};

const getSeller = async (container: MedusaContainer) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [store],
  } = await query.graph({ entity: "store", fields: ["metadata"] });

  const seller = Object.fromEntries(
    Object.keys(SELLER_FIELDS).map((key) => [
      key,
      String(store?.metadata?.[key] ?? "").trim(),
    ])
  ) as InvoiceSeller;

  const missing = Object.entries(SELLER_FIELDS)
    .filter(([key]) => !seller[key as keyof InvoiceSeller])
    .map(([key, label]) => `${label} (${key})`);

  return { seller, missing };
};

type GetInvoiceInput = {
  order_id: string;
  /** Limits the invoice to this customer's orders. */
  customer_id?: string;
};

export const getInvoice = async (
  { order_id, customer_id }: GetInvoiceInput,
  container: MedusaContainer
): Promise<Invoice> => {
  const { result: order } = await getOrderDetailWorkflow(container).run({
    input: {
      order_id,
      filters: {
        is_draft_order: false,
        ...(customer_id ? { customer_id } : {}),
      },
      fields: [
        "id",
        "display_id",
        "status",
        "created_at",
        "currency_code",
        "customer_id",
        "metadata",
        "total",
        "credit_line_total",
        "item_total",
        "shipping_total",
        "discount_total",
        "items.*",
      ],
    },
  });
  const details = order?.metadata?.invoice as InvoiceDetails | undefined;

  if (
    !order ||
    !details ||
    (customer_id && order.customer_id !== customer_id)
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Нэхэмжлэх олдсонгүй."
    );
  }

  const { seller, missing } = await getSeller(container);

  if (missing.length) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      customer_id
        ? "Нэхэмжлэх бэлтгэгдэж байна. Борлуулагчтай холбогдоно уу."
        : `Settings → Store → Metadata хэсэгт дутуу байна: ${missing.join(", ")}`
    );
  }

  return {
    number: getInvoiceNumber(order.display_id!),
    ordered_at: order.created_at,
    due_at: details.due_at,
    is_canceled: order.status === "canceled",
    currency_code: order.currency_code,
    seller,
    buyer: details.buyer,
    items: (order.items ?? []).map((item) => ({
      sku: item.variant_sku ?? "",
      title: [item.product_title ?? item.title, item.variant_title]
        .filter(Boolean)
        .join(" · "),
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
      total: Number(item.unit_price) * Number(item.quantity),
    })),
    shipping_total: Number(order.shipping_total ?? 0),
    discount_total: Number(order.discount_total ?? 0),
    // Canceling a paid order takes what was refunded off its total
    total: Number(order.total) + Number(order.credit_line_total ?? 0),
  };
};
