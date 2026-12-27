import { cleanName } from "../../hooks/api/categories";

export type SpecRow = { key: number; name: string; value: string };

/**
 * What building materials are usually described by, with an example of each.
 * The examples only show how to write a value: one left empty isn't saved.
 */
export const SPEC_EXAMPLES: Record<string, string> = {
  Брэнд: "Knauf",
  "Үйлдвэрлэсэн улс": "Монгол",
  Зориулалт: "Дотор хана, шал",
  Материал: "Керамик",
  Хэмжээ: "600 × 600 × 9 мм",
  "Марк, бат бэх": "M400",
  Зарцуулалт: "4–5 кг/м²",
  Өнгө: "Цагаан",
};

let lastKey = 0;

export const createSpecRow = (name = "", value = ""): SpecRow => ({
  key: ++lastKey,
  name,
  value,
});

/** What a product has already, then the usual ones it doesn't have. */
export const createSpecRows = (specs: Record<string, string> = {}) => [
  ...Object.entries(specs).map(([name, value]) => createSpecRow(name, value)),
  ...Object.keys(SPEC_EXAMPLES)
    .filter((name) => !(name in specs))
    .map((name) => createSpecRow(name)),
];

export const isFilled = ({ value }: SpecRow) => Boolean(value.trim());

/** Errors by row key. Only those with a value count, the rest are left out. */
export const validateSpecs = (rows: SpecRow[]) => {
  const errors: Record<string, string> = {};
  const seen = new Set<string>();

  for (const { key, name } of rows.filter(isFilled)) {
    const cleaned = cleanName(name).toLowerCase();

    if (!cleaned) {
      errors[`spec-${key}`] = "Үзүүлэлтийн нэрийг бичнэ үү.";
    } else if (seen.has(cleaned)) {
      errors[`spec-${key}`] = "Давхардсан байна.";
    }

    seen.add(cleaned);
  }

  return errors;
};

/** A product's specs are its metadata, which the store shows as they are. */
export const readSpecs = (metadata?: Record<string, unknown> | null) =>
  Object.fromEntries(
    Object.entries(metadata ?? {}).flatMap(([name, value]) =>
      ["string", "number", "boolean"].includes(typeof value) && value !== ""
        ? [[name, String(value)]]
        : []
    )
  );
