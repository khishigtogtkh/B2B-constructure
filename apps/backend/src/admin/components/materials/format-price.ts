import type { AdminMaterial } from "../../../api/admin/materials/list-materials";
import { formatAmount } from "../../utils";

/** The price of a product, or the range when its variants differ. */
export const formatPrice = ({ min_price, max_price }: AdminMaterial) => {
  if (min_price === null || max_price === null) {
    return "Үнэ оруулаагүй";
  }

  const from = formatAmount(min_price, "mnt");

  return min_price === max_price
    ? from
    : `${from} – ${max_price.toLocaleString("en-US")}`;
};
