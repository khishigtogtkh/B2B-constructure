/** The money is with the seller, at least the part that wasn't refunded. */
export const isPaidFor = (paymentStatus?: string) =>
  paymentStatus === "captured" || paymentStatus === "partially_refunded";
