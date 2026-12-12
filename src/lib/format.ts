const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const share = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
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
  const lowText = formatMoney(low);
  if (lowText === formatMoney(high)) return `about ${lowText}`;
  return `${lowText} to ${formatMoney(high)}`;
}

export function formatShare(value: number): string {
  return share.format(value);
}

export function formatCount(value: number): string {
  return count.format(value);
}
