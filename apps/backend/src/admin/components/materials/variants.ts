import { cleanName } from "../../hooks/api/categories";
import { toNumber } from "./number-input";

export type VariantRow = {
  key: number;
  name: string;
  price: string;
  stock: string;
  sku: string;
};

let lastKey = 0;

export const createVariantRow = (): VariantRow => ({
  key: ++lastKey,
  name: "",
  price: "",
  stock: "",
  sku: "",
});

/** Errors by field and row key, such as "price-1". */
export const validateVariants = (rows: VariantRow[]) => {
  const errors: Record<string, string> = {};
  const seen = new Set<string>();

  for (const { key, name, price } of rows) {
    const cleaned = cleanName(name).toLowerCase();

    // A product that's sold one way doesn't need to name it
    if (rows.length > 1 && !cleaned) {
      errors[`name-${key}`] = "Нэрийг бичнэ үү.";
    } else if (cleaned && seen.has(cleaned)) {
      errors[`name-${key}`] = "Давхардсан байна.";
    }

    if (!toNumber(price)) {
      errors[`price-${key}`] = "Үнээ бичнэ үү.";
    }

    seen.add(cleaned);
  }

  return errors;
};
