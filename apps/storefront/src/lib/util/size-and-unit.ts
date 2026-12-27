import type { StoreProductVariant } from "@medusajs/types"

const UNIT =
  /^(.+?) \/ (ширхэг|ш|уут|сав|хайрцаг|боодол|багц|хос|рулон|хуудас|комплект|м|м²|м³|кг|тн?|л)$/i

/** "25 кг / уут" is a size and the unit it is sold by. */
export function sizeAndUnit(variant?: StoreProductVariant) {
  const title = variant?.title?.trim() || ""
  if (/^default( variant)?$/i.test(title)) return { size: "", unit: "" }
  const match = title.match(UNIT)
  return match ? { size: match[1], unit: match[2] } : { size: title, unit: "" }
}
