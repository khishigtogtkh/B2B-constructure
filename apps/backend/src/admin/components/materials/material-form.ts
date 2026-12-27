import { cleanName } from "../../hooks/api/categories";
import type { Material, useUpdateMaterial } from "../../hooks/api/materials";
import type { ImageRow } from "./images-field";
import { toNumber } from "./number-input";
import { createSpecRows, isFilled, readSpecs, validateSpecs } from "./specs";
import { createVariantRow, validateVariants, VariantRow } from "./variants";

export type SavedVariantRow = VariantRow & {
  /** What is saved. A row that was just added has none. */
  saved?: Material["variants"][number];
};

export const createMaterialForm = (material: Material) => ({
  title: material.title,
  publish: material.status === "published",
  description: material.description,
  categories: material.categories.map(({ id, name }) => ({
    id,
    name: cleanName(name),
  })),
  images: material.images.map(
    (image): ImageRow => ({ ...image, key: image.id ?? image.url })
  ),
  specs: createSpecRows(readSpecs(material.metadata)),
  variants: material.variants.map(
    (saved): SavedVariantRow => ({
      ...createVariantRow(),
      name: saved.name,
      price: String(saved.price ?? ""),
      stock: String(saved.stock ?? ""),
      sku: saved.sku ?? "",
      saved,
    })
  ),
});

export type MaterialForm = ReturnType<typeof createMaterialForm>;

/** Errors by field, with those of specs and variants by their row key. */
export const validateMaterialForm = (form: MaterialForm) => {
  const errors: Record<string, string> = {
    ...validateSpecs(form.specs),
    ...validateVariants(form.variants),
  };

  if (!cleanName(form.title)) {
    errors.title = "Барааны нэрээ бичнэ үү.";
  }

  for (const { key, stock, saved } of form.variants) {
    if (saved && saved.stock !== null && toNumber(stock) < saved.reserved) {
      errors[`stock-${key}`] = `${saved.reserved}-аас бага байж болохгүй.`;
    }
  }

  return errors;
};

export const toMaterialInput = (
  form: MaterialForm
): Parameters<ReturnType<typeof useUpdateMaterial>["mutateAsync"]>[0] => ({
  title: form.title,
  description: form.description,
  publish: form.publish,
  category_ids: form.categories.map(({ id }) => id),
  images: form.images.map(({ id, url, file }) => ({ id, url, file })),
  specs: form.specs
    .filter(isFilled)
    .map(({ name, value }) => ({ name: cleanName(name), value })),
  variants: form.variants.map(({ name, price, stock, sku, saved }) => ({
    id: saved?.id,
    name,
    price: toNumber(price),
    sku: sku.trim() || undefined,
    // Left out when unchanged, not to undo what was handed over meanwhile
    ...(saved && (saved.stock === null || toNumber(stock) === saved.stock)
      ? {}
      : { stock: toNumber(stock), previous_stock: saved?.stock ?? undefined }),
  })),
});
