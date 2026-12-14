// Published ranges use "to", while older fixtures use a dash between dollar amounts.
export function lowerEdge(label: string): string {
  return label.split(/ to |[-–](?=\s*\$)/, 1)[0].trimEnd().replace(/ and (over|up)$/, "");
}

// Let Intl scale and round in one step. Multiplying 0.145 by 100 first falls just short of 14.5.
const wholePercent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

export function perHundred(rate: number): string {
  if (rate === 0) return "Trades under $10 broke even";
  const dollars = wholePercent.format(Math.abs(rate)).replace("%", "");
  const amount = dollars === "0" ? "Less than $1" : `About $${dollars}`;
  return `${amount} ${rate < 0 ? "lost" : "gained"} for every $100 staked`;
}
