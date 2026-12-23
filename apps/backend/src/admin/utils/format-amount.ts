export const formatAmount = (amount: number, currency_code: string) => {
  // Chrome doesn't ship Mongolian locale data and would show "MNT 28,000.00".
  // Möngö are not used in practice, so tögrög amounts have no decimals.
  if (currency_code?.toLowerCase() === "mnt") {
    const formatted = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(Math.abs(amount));

    return `${amount < 0 ? "-" : ""}₮ ${formatted}`;
  }

  return new Intl.NumberFormat("mn-MN", {
    style: "currency",
    currency: currency_code,
  }).format(amount);
};
