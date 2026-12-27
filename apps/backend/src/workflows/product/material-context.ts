import { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { latinHandle, makeUnique } from "../../utils/latin-handle";

/** The warehouse customers pick up from, and the profile its pickup covers. */
export const getPickupWarehouse = async (container: MedusaContainer) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: [
      "id",
      "fulfillment_sets.type",
      "fulfillment_sets.service_zones.shipping_options.shipping_profile_id",
    ],
  });

  for (const location of locations) {
    const profileId = location.fulfillment_sets
      ?.filter((set) => set?.type === "pickup")
      .flatMap((set) => set?.service_zones ?? [])
      .flatMap((zone) => zone?.shipping_options ?? [])
      .find((option) => option?.shipping_profile_id)?.shipping_profile_id;

    if (profileId) {
      return { location_id: location.id, shipping_profile_id: profileId };
    }
  }

  throw new MedusaError(
    MedusaError.Types.INVALID_DATA,
    "Агуулахаас авах тохиргоо олдсонгүй. Эхлээд агуулахаа тохируулна уу."
  );
};

/** Fills in missing SKUs, and refuses ones that are already in use. */
export const resolveSkus = async (
  title: string,
  variants: { value: string; sku?: string }[],
  container: MedusaContainer
) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const skus = variants.map(
    ({ value, sku }) =>
      sku?.trim() ||
      latinHandle(`${title} ${value}`).toUpperCase().slice(0, 40) ||
      "BARAA"
  );
  const chosen = variants.flatMap(({ sku }) => sku?.trim() || []);
  const duplicate = chosen.find((sku, index) => chosen.indexOf(sku) !== index);

  const [{ data: usedVariants }, { data: usedItems }] = await Promise.all([
    query.graph({
      entity: "product_variant",
      fields: ["sku"],
      filters: { $or: skus.map((sku) => ({ sku: { $like: `${sku}%` } })) },
    }),
    query.graph({
      entity: "inventory_item",
      fields: ["sku"],
      filters: { $or: skus.map((sku) => ({ sku: { $like: `${sku}%` } })) },
    }),
  ]);
  const taken = new Set(
    [...usedVariants, ...usedItems].flatMap(({ sku }) => sku || [])
  );
  const used = duplicate ?? chosen.find((sku) => taken.has(sku));

  if (used) {
    throw new MedusaError(
      MedusaError.Types.DUPLICATE_ERROR,
      `«${used}» код өөр бараанд байна. Өөр код бичнэ үү.`
    );
  }

  chosen.forEach((sku) => taken.add(sku));

  return skus.map((sku, index) => {
    if (variants[index].sku?.trim()) {
      return sku;
    }

    const unique = makeUnique(sku, taken);
    taken.add(unique);
    return unique;
  });
};
