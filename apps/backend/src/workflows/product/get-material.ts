import type { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getPickupWarehouse } from "./material-context";

type Price = {
  id: string;
  amount: number;
  currency_code: string;
  price_list_id: string | null;
  rules_count: number | null;
  min_quantity: number | null;
  max_quantity: number | null;
};

export type MaterialVariant = {
  id: string;
  name: string;
  sku: string | null;
  price: number | null;
  /** What the warehouse has. Null when it can't be changed here. */
  stock: number | null;
  /** How much of it is ordered but not handed over yet. */
  reserved: number;
  prices: Price[];
  options: { id: string; value: string; option_id: string }[];
  inventory_item_id: string | null;
  has_stock_level: boolean;
};

const isBasePrice = (price: Price) =>
  price.currency_code === "mnt" &&
  !price.price_list_id &&
  !price.rules_count &&
  (price.min_quantity ?? 1) <= 1 &&
  !price.max_quantity;

/** The price everyone pays, out of all prices of a variant. */
export const findBasePrice = (prices: Price[]) => prices.find(isBasePrice);

/** Everything about a product that its page in the dashboard shows. */
export const getMaterial = async (id: string, container: MedusaContainer) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const [warehouse, { data: products }, { data: stores }] = await Promise.all([
    getPickupWarehouse(container),
    query.graph({
      entity: "product",
      filters: { id },
      fields: [
        "id",
        "title",
        "handle",
        "status",
        "description",
        "thumbnail",
        "metadata",
        "images.id",
        "images.url",
        "images.rank",
        "categories.id",
        "categories.name",
        "options.id",
        "options.title",
        "options.values.id",
        "options.values.value",
        "sales_channels.id",
        "shipping_profile.id",
        "variants.id",
        "variants.title",
        "variants.sku",
        "variants.variant_rank",
        "variants.created_at",
        "variants.manage_inventory",
        "variants.options.id",
        "variants.options.value",
        "variants.options.option_id",
        "variants.price_set.prices.*",
        "variants.inventory_items.required_quantity",
        "variants.inventory_items.inventory.id",
        "variants.inventory_items.inventory.location_levels.location_id",
        "variants.inventory_items.inventory.location_levels.stocked_quantity",
        "variants.inventory_items.inventory.location_levels.reserved_quantity",
      ],
    }),
    query.graph({ entity: "store", fields: ["default_sales_channel_id"] }),
  ]);
  // The types don't know the links between modules
  const product = products[0] as any;

  if (!product) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Бараа олдсонгүй.");
  }

  const variants = [...(product.variants ?? [])]
    .sort(
      (a, b) =>
        (a.variant_rank ?? 0) - (b.variant_rank ?? 0) ||
        +new Date(a.created_at) - +new Date(b.created_at)
    )
    .map((variant): MaterialVariant => {
      const items = variant.inventory_items ?? [];
      // A variant made up of several items has its stock kept by item
      const item =
        variant.manage_inventory &&
        items.length === 1 &&
        Number(items[0].required_quantity) === 1
          ? items[0].inventory
          : undefined;
      const level = item?.location_levels?.find(
        (level: any) => level?.location_id === warehouse.location_id
      );
      const prices: Price[] = (variant.price_set?.prices ?? []).map(
        (price: any) => ({ ...price, amount: Number(price.amount) })
      );

      return {
        id: variant.id,
        name: variant.title,
        sku: variant.sku,
        price: findBasePrice(prices)?.amount ?? null,
        stock: item ? Number(level?.stocked_quantity ?? 0) : null,
        reserved: Number(level?.reserved_quantity ?? 0),
        prices,
        options: variant.options ?? [],
        inventory_item_id: item?.id ?? null,
        has_stock_level: Boolean(level),
      };
    });

  return {
    product: product as {
      id: string;
      title: string;
      handle: string;
      status: string;
      description: string | null;
      thumbnail: string | null;
      metadata: Record<string, unknown> | null;
      images: { id: string; url: string; rank: number }[];
      categories: { id: string; name: string }[];
      options: {
        id: string;
        title: string;
        values: { id: string; value: string }[];
      }[];
      sales_channels: { id: string }[];
    },
    variants,
    warehouse,
    sales_channel_id: stores[0]?.default_sales_channel_id as string | undefined,
    has_pickup: product.shipping_profile?.id === warehouse.shipping_profile_id,
  };
};
