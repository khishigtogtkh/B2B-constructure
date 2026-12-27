import type { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getPickupWarehouse } from "./material-context";

export type StockItem = {
  id: string;
  title: string | null;
  sku: string | null;
  /** What the warehouse has. */
  stock: number;
  /** How much of it is ordered, but still in the warehouse. */
  reserved: number;
  has_stock_level: boolean;
  location: { id: string; name: string };
  /** What is sold from it. More than one when it is part of a set. */
  variants: {
    id: string;
    name: string;
    product: { id: string; title: string; thumbnail: string | null };
  }[];
};

/** What the warehouse has of one variant, and what it is. */
export const getStockItem = async (
  id: string,
  container: MedusaContainer
): Promise<StockItem> => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { location_id } = await getPickupWarehouse(container);
  const [{ data: items }, { data: locations }] = await Promise.all([
    query.graph({
      entity: "inventory_item",
      filters: { id },
      fields: [
        "id",
        "title",
        "sku",
        "location_levels.location_id",
        "location_levels.stocked_quantity",
        "location_levels.reserved_quantity",
        "variants.id",
        "variants.title",
        "variants.product.id",
        "variants.product.title",
        "variants.product.thumbnail",
      ],
    }),
    query.graph({
      entity: "stock_location",
      filters: { id: location_id },
      fields: ["name"],
    }),
  ]);
  // The types don't know the links between modules
  const item = items[0] as any;

  if (!item) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Агуулахын бараа олдсонгүй."
    );
  }

  const level = item.location_levels?.find(
    (level: any) => level?.location_id === location_id
  );

  return {
    id: item.id,
    title: item.title,
    sku: item.sku,
    stock: Number(level?.stocked_quantity ?? 0),
    reserved: Number(level?.reserved_quantity ?? 0),
    has_stock_level: Boolean(level),
    location: { id: location_id, name: locations[0].name },
    variants: (item.variants ?? [])
      .filter((variant: any) => variant?.product)
      .map(({ id, title, product }: any) => ({
        id,
        name: title,
        product: {
          id: product.id,
          title: product.title,
          thumbnail: product.thumbnail,
        },
      })),
  };
};
