const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
// Both ends of a range keep one decimal, so -$340.3M to -$340.0M reads consistently.
const rangeEnd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const share = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const shareTwo = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedShare = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
const moneyWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 0 });
const compactCount = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-US");

// Compact units for headlines and chart labels, e.g. -$8.4M.
export function formatMoney(value: number): string {
  return money.format(value);
}

// Whole dollars for data tables, e.g. -$8,359,659.
export function formatDollars(value: number): string {
  return dollars.format(value);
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

// A share to two decimals, for figures that one decimal would round to 100%, e.g. 99.99%.
export function formatShareTwo(value: number): string {
  return shareTwo.format(value);
}

// Compact money with no decimals, for the landing headline, e.g. $340M.
export function formatMoneyWhole(value: number): string {
  return moneyWhole.format(value);
}

// Compact count with no decimals, e.g. 77M.
export function formatCompactCount(value: number): string {
  return compactCount.format(value);
}

// A rate that can be a gain or a loss, e.g. +1.8% or -18.5%.
export function formatSignedShare(value: number): string {
  return signedShare.format(value);
}

export function formatCount(value: number): string {
  return count.format(value);
}

const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// A calendar date in UTC, e.g. 19 July 2026. Takes YYYY-MM-DD or an ISO timestamp; only the date part is used.
export function formatDate(value: string): string {
  return longDate.format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}
