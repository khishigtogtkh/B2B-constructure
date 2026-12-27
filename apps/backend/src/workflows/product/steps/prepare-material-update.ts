import { MedusaError, ProductStatus } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { findBasePrice, getMaterial } from "../get-material";
import { resolveSkus } from "../material-context";

/** The name of the only variant of a product, when the admin gives none. */
const ONLY_VARIANT = "Стандарт";

export type UpdateMaterialInput = {
  id: string;
  title: string;
  description: string;
  publish: boolean;
  category_ids: string[];
  /** In order. The first one stands for the product. */
  images: { id?: string; url: string }[];
  specs: { name: string; value: string }[];
  /** In order. The ones left out are deleted. */
  variants: {
    id?: string;
    name: string;
    price: number;
    sku?: string;
    stock?: number;
    /** What the stock was when the admin started to change it. */
    previous_stock?: number;
  }[];
};

const cleanText = (text: string) => text.trim().replace(/\s+/g, " ");

const refuse = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message);

/**
 * Compares the page with what is saved, and works out what each part of the
 * update has to do. Refuses the whole update before anything has changed.
 */
export const prepareMaterialUpdateStep = createStep(
  "prepare-material-update",
  async (input: UpdateMaterialInput, { container }) => {
    const saved = await getMaterial(input.id, container);
    const { product, warehouse, sales_channel_id } = saved;
    const savedVariants = new Map(saved.variants.map((v) => [v.id, v]));
    const kept = new Set(input.variants.flatMap(({ id }) => id ?? []));
    const variants = input.variants.map((variant) => ({
      ...variant,
      name: cleanText(variant.name) || ONLY_VARIANT,
      sku: variant.sku?.trim() || undefined,
      saved: variant.id ? savedVariants.get(variant.id) : undefined,
    }));

    if (variants.some(({ id, saved }) => id && !saved)) {
      throw refuse(
        "Хувилбар энэ хооронд устсан байна. Хуудсаа дахин ачаална уу."
      );
    }

    const names = variants.map(({ name }) => name.toLowerCase());

    if (new Set(names).size !== names.length) {
      throw refuse("Ижил нэртэй хувилбар хоёр удаа орсон байна.");
    }

    const removed = saved.variants.filter(({ id }) => !kept.has(id));

    for (const { name, reserved } of removed) {
      if (reserved > 0) {
        throw refuse(
          `«${name}» хувилбарыг захиалсан ${reserved} ширхэг хүлээгдэж байгаа тул хасах боломжгүй.`
        );
      }
    }

    for (const { name, stock, previous_stock, saved } of variants) {
      if (!saved || stock === undefined || stock === saved.stock) {
        continue;
      }

      if (saved.stock === null) {
        throw refuse(`«${name}» хувилбарын үлдэгдлийг эндээс засах боломжгүй.`);
      }

      if (previous_stock !== saved.stock) {
        throw refuse(
          `«${name}» хувилбарын үлдэгдэл энэ хооронд ${saved.stock} болсон байна. Хуудсаа дахин ачаалж засна уу.`
        );
      }

      if (stock < saved.reserved) {
        throw refuse(
          `«${name}»: ${saved.reserved} ширхэгийг захиалсан тул агуулахын тоо түүнээс бага байж болохгүй.`
        );
      }
    }

    // Only new and changed codes, as the rest are in use by the product itself
    const withNewSku = variants.filter(
      ({ sku, saved }) => !saved?.sku || (sku && sku !== saved.sku)
    );
    const newSkus = await resolveSkus(
      cleanText(input.title),
      withNewSku.map(({ name, sku }) => ({ value: name, sku })),
      container
    );
    const skus = new Map(withNewSku.map((v, i) => [v, newSkus[i]]));
    const skuOf = (variant: (typeof variants)[number]) =>
      skus.get(variant) ?? variant.saved!.sku!;

    const existing = variants.filter(({ saved }) => saved);
    const added = variants.filter(({ saved }) => !saved);
    const renamed = existing.filter(({ name, saved }) => name !== saved!.name);
    // Every product added in this dashboard is chosen by one option
    const option = product.options.length === 1 ? product.options[0] : null;

    if (added.length && !option) {
      throw refuse("Энэ бараанд эндээс хувилбар нэмэх боломжгүй.");
    }

    const valueOf = (variant: (typeof saved.variants)[number]) =>
      variant.options.find(({ option_id }) => option_id === option?.id);

    const specNames = new Set(input.specs.map(({ name }) => cleanText(name)));
    const removedSpecs = Object.entries(product.metadata ?? {})
      .filter(
        ([name, value]) => typeof value !== "object" && !specNames.has(name)
      )
      .map(([name]) => [name, ""]);
    const channelIds = product.sales_channels.map(({ id }) => id);

    return new StepResponse({
      product: {
        id: product.id,
        title: cleanText(input.title),
        description: input.description.trim() || null,
        status: input.publish
          ? ProductStatus.PUBLISHED
          : product.status === ProductStatus.PUBLISHED
          ? ProductStatus.DRAFT
          : (product.status as ProductStatus),
        category_ids: input.category_ids,
        images: input.images,
        thumbnail: input.images[0]?.url ?? null,
        // An empty value removes its key
        metadata: Object.fromEntries([
          ...removedSpecs,
          ...input.specs.map((s) => [cleanText(s.name), s.value.trim()]),
        ]),
        // Without these two, customers can't order it
        ...(saved.has_pickup
          ? {}
          : { shipping_profile_id: warehouse.shipping_profile_id }),
        ...(sales_channel_id && !channelIds.includes(sales_channel_id)
          ? {
              sales_channels: [...channelIds, sales_channel_id].map((id) => ({
                id,
              })),
            }
          : {}),
      },
      removed_variant_ids: removed.map(({ id }) => id),
      option_updates: option
        ? {
            product_id: product.id,
            option_id: option.id,
            removed: removed.flatMap((v) => valueOf(v)?.id ?? []),
            renamed: [
              // Frees the names of the removed ones, to be used again
              ...removed.map((variant) => ({ variant, to: undefined })),
              ...renamed.map(({ name, saved }) => ({
                variant: saved!,
                to: name,
              })),
            ].flatMap(({ variant, to }) => {
              const value = valueOf(variant);
              return value
                ? [{ id: value.id, from: value.value, to: to ?? value.id }]
                : [];
            }),
            added: added.map(({ name }) => name),
          }
        : null,
      updated_variants: existing
        .map((variant) => {
          const { id, name, price, saved } = variant;
          const base = findBasePrice(saved!.prices);

          return {
            id: id!,
            title: name,
            sku: skuOf(variant),
            variant_rank: variants.indexOf(variant),
            // Prices left out are deleted, so the others are passed on
            ...(base?.amount === price
              ? {}
              : {
                  prices: [
                    ...saved!.prices
                      .filter(({ id }) => id !== base?.id)
                      .map(({ id, amount, currency_code }) => ({
                        id,
                        amount,
                        currency_code,
                      })),
                    {
                      ...(base ? { id: base.id } : {}),
                      amount: price,
                      currency_code: "mnt",
                    },
                  ],
                }),
          };
        }),
      updated_items: existing.flatMap((variant) => {
        const { name, saved } = variant;
        const sku = skuOf(variant);

        return saved!.inventory_item_id &&
          (name !== saved!.name || sku !== saved!.sku)
          ? [{ id: saved!.inventory_item_id, sku, title: name }]
          : [];
      }),
      added_variants: added.map((variant) => ({
        product_id: product.id,
        title: variant.name,
        sku: skuOf(variant),
        variant_rank: variants.indexOf(variant),
        options: { [option!.title]: variant.name },
        manage_inventory: true,
        allow_backorder: false,
        prices: [{ currency_code: "mnt", amount: variant.price }],
      })),
      updated_levels: existing.flatMap(({ stock, saved }) =>
        saved!.has_stock_level && stock !== undefined && stock !== saved!.stock
          ? [
              {
                inventory_item_id: saved!.inventory_item_id!,
                location_id: warehouse.location_id,
                stocked_quantity: stock,
              },
            ]
          : []
      ),
      location_id: warehouse.location_id,
      // For new variants, and ones the warehouse has never had
      opening_stock: variants.flatMap((variant) =>
        !variant.saved ||
        (variant.saved.inventory_item_id && !variant.saved.has_stock_level)
          ? [{ sku: skuOf(variant), quantity: variant.stock ?? 0 }]
          : []
      ),
    });
  }
);
