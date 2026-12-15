// The first index from which every remaining rate is positive, or -1 when there is none or the
// very first rate is already positive (no smaller group to split from). Null rates never count.
export function firstAllPositiveIndex(rates: readonly (number | null)[]): number {
  const first = rates.findIndex((rate) => rate !== null && rate > 0);
  if (first <= 0) return -1;
  return rates.slice(first).every((rate) => rate !== null && rate > 0) ? first : -1;
}

// Published ranges use "to", while older fixtures use a dash between dollar amounts.
export function lowerEdge(label: string): string {
  return label.split(/ to |[-–](?=\s*\$)/, 1)[0].trimEnd().replace(/ and (over|up)$/, "");
}

// The other end of a range label: the last amount named, with the open-ended "and over/ups"
// removed so two venues' top buckets compare equal whatever wording they use.
export function upperEdge(label: string): string {
  const parts = label.split(/ to |[-–](?=\s*\$)/);
  return parts[parts.length - 1].trim().replace(/ and (over|up)$/, "");
}

// Whether two edge tokens name the same amount, whatever the format: "$1k" and "$1,000" are
// the same edge. Non-amount surroundings (an "Under" prefix, say) must still match.
export function sameEdge(a: string, b: string): boolean {
  if (a === b) return true;
  const amount = (token: string) => {
    const match = /\$([\d,]+)(k)?/i.exec(token);
    return match ? { value: Number(match[1].replace(/,/g, "")) * (match[2] ? 1000 : 1), rest: token.replace(match[0], "$N") } : null;
  };
  const ea = amount(a);
  const eb = amount(b);
  return ea !== null && eb !== null && ea.value === eb.value && ea.rest === eb.rest;
}

// Let Intl scale and round in one step. Multiplying 0.145 by 100 first falls just short of 14.5.
const wholePercent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

export function perHundred(rate: number): string {
  if (rate === 0) return "Trades under $10 broke even";
  const dollars = wholePercent.format(Math.abs(rate)).replace("%", "");
  const amount = dollars === "0" ? "Less than $1" : `About $${dollars}`;
  return `${amount} ${rate < 0 ? "lost" : "gained"} for every $100 staked`;
}
