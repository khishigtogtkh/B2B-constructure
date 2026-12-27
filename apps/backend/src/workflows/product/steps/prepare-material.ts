import {
  ContainerRegistrationKeys,
  MedusaError,
  ProductStatus,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { latinHandle, makeUnique } from "../../../utils/latin-handle";
import { getPickupWarehouse, resolveSkus } from "../material-context";

/** What the variants are chosen by, shown as a column heading in the store. */
const OPTION = "Савлагаа";

/** The name of the only variant of a product, when the admin gives none. */
const ONLY_VARIANT = "Стандарт";

export type CreateMaterialInput = {
  title: string;
  category_ids: string[];
  description?: string;
  image_url?: string;
  publish: boolean;
  specs?: { name: string; value: string }[];
  variants: { name: string; price: number; stock: number; sku?: string }[];
};

const cleanText = (text: string) => text.trim().replace(/\s+/g, " ");

/** Turns the short form into a complete product, filling in the rest. */
export const prepareMaterialStep = createStep(
  "prepare-material",
  async (input: CreateMaterialInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const title = cleanText(input.title);
    const names = input.variants.map(
      ({ name }) => cleanText(name) || ONLY_VARIANT
    );

    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Ижил нэртэй хувилбар хоёр удаа орсон байна."
      );
    }

    const base = latinHandle(title) || "baraa";
    const [warehouse, skus, { data: sameHandles }, { data: stores }] =
      await Promise.all([
        getPickupWarehouse(container),
        resolveSkus(
          title,
          input.variants.map(({ name, sku }) => ({ value: name, sku })),
          container
        ),
        query.graph({
          entity: "product",
          fields: ["handle"],
          filters: { handle: { $like: `${base}%` } },
        }),
        query.graph({
          entity: "store",
          fields: ["default_sales_channel_id"],
        }),
      ]);
    const salesChannelId = stores[0]?.default_sales_channel_id;

    if (!salesChannelId) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Дэлгүүрийн үндсэн борлуулалтын суваг тохируулаагүй байна."
      );
    }

    return new StepResponse({
      location_id: warehouse.location_id,
      stock: skus.map((sku, i) => ({ sku, quantity: input.variants[i].stock })),
      product: {
        title,
        handle: makeUnique(base, new Set(sameHandles.map((p) => p.handle))),
        description: input.description?.trim() || undefined,
        status: input.publish ? ProductStatus.PUBLISHED : ProductStatus.DRAFT,
        thumbnail: input.image_url,
        images: input.image_url ? [{ url: input.image_url }] : [],
        category_ids: input.category_ids,
        // The store lists these on the product page
        metadata: input.specs?.length
          ? Object.fromEntries(input.specs.map((s) => [s.name, s.value]))
          : undefined,
        shipping_profile_id: warehouse.shipping_profile_id,
        sales_channels: [{ id: salesChannelId }],
        options: [{ title: OPTION, values: names }],
        variants: input.variants.map(({ price }, i) => ({
          title: names[i],
          sku: skus[i],
          options: { [OPTION]: names[i] },
          manage_inventory: true,
          allow_backorder: false,
          prices: [{ currency_code: "mnt", amount: price }],
        })),
      },
    });
  }
);
