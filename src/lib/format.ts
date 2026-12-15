const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
  // ICU versions disagree on whether a compact value keeps a trailing ".0" (ICU 78 prints -$340.0M), so say it.
  trailingZeroDisplay: "stripIfInteger",
});
// Both ends of a range keep one decimal, so -$340.3M to -$340.0M reads consistently.
const rangeEnd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const share = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const shareTwo = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedShare = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
const tinyShare = new Intl.NumberFormat("en-US", { style: "percent", maximumSignificantDigits: 1, signDisplay: "exceptZero" });
const moneyWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-US");

// Compact units for headlines and chart labels, e.g. -$8.4M.
export function formatMoney(value: number): string {
  return money.format(value);
}

// Two ends that round to the same compact figure read as one estimate.
export function formatMoneyRange(low: number, high: number): string {
  const lowText = rangeEnd.format(low);
  const highText = rangeEnd.format(high);
  if (lowText === highText) return `about ${formatMoney(low)}`;
  return `${lowText} to ${highText}`;
}

export function formatShare(value: number): string {
  return share.format(value);
}

// A share to two decimals, for figures that one decimal would round to 100%, e.g. 99.99%. A value below 1 never shows as 100.00%.
export function formatShareTwo(value: number): string {
  const text = shareTwo.format(value);
  return text === "100.00%" && value < 1 ? "99.99%" : text;
}

// Compact money with no decimals, for the landing headline, e.g. $340M.
export function formatMoneyWhole(value: number): string {
  return moneyWhole.format(value);
}

// Keep the edition's boundaries exact. Only abbreviate whole thousands.
export function compactTradeSize(label: string): string {
  return label
    .replace(/(\$\d{1,3}),000(?= |$)/g, "$1k")
    .replace(/ to (?=\$)/, "–")
    .replace(/ and (over|up)$/, "+");
}

// A rate that can be a gain or a loss, e.g. +1.8% or -18.5%.
export function formatSignedShare(value: number): string {
  // Keep the sign when rounding to one decimal place would imply a break-even result.
  if (value !== 0 && Math.abs(value) < 0.0005) return tinyShare.format(value);
  return signedShare.format(value);
}

export function formatCount(value: number): string {
  return count.format(value);
}

const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// A calendar date in UTC, e.g. 19 July 2026. Takes YYYY-MM-DD or an ISO timestamp. The
// timestamp is parsed as a whole, so an offset is converted to UTC first; slicing the date
// part would keep the writer's local date instead. A timestamp with no offset is read as UTC.
export function formatDate(value: string): string {
  const zoned = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : /(?:z|[+-]\d{2}(?::?\d{2})?)$/i.test(value)
      ? // Date parsing rejects an hour-only offset (+05); give it explicit minutes.
        value.replace(/([+-]\d{2})$/, "$1:00")
      : `${value}Z`;
  return longDate.format(new Date(zoned));
}
