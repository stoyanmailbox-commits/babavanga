/**
 * Colour for a signed change: green when it is for the better, red when for the worse.
 * Gold is reserved for forecast marks (dots and fans), never for direction.
 *
 * By default a rise is good. For the series below a rise is bad news, so the
 * colours flip: dearer living, more deaths or debt are red, not green.
 */
const RISE_IS_BAD: (string | RegExp)[] = [
  /^hicp-/, "rent-index", "construction-cost", "mortgage-rate", "ctx-euribor", "ctx-hicp-eu", "ind-producer-prices",
  "unemployment", "pop-deaths", "pop-share-65", "pop-median-age", "wage-gap", "income-gini", "income-ratio",
  "edu-leavers", "edu-neet",
  "health-infant", "health-pocket", /^health-d-/,
  "energy-power-price", "energy-gas-price", "energy-cold-homes", "energy-dependence", "energy-emissions",
  "fin-debt", "fin-debt-eur",
  /^safe-/,
  /^env-(pm25|sox|nox|waste)/, "trans-road-ghg",
  "sav-consumer-rate", /^living-(?!satisfaction)/, "pen-old-ratio",
];
/** Neither direction is good or bad in itself: spending shares, for one, are choices. */
const NEUTRAL: (string | RegExp)[] = [/^fin-spend/, "fin-revenue", "energy-gen-coal", "energy-gen-total", "trade-imports", "mortgage-outstanding", "health-beds", "agri-land-price", "agri-pasture-price", "trans-cars", "trans-new-cars", /^trans-fuel-/, "digi-social", /^fam-/, "sav-overnight", "sav-term", "sav-consumer-loans", "pen-recipients", /^pen-spending/, /^cul-papers/];

const has = (list: (string | RegExp)[], id: string) => list.some((x) => (typeof x === "string" ? x === id : x.test(id)));

export type Polarity = 1 | -1 | 0;
export const polarity = (id: string): Polarity => (has(RISE_IS_BAD, id) ? -1 : has(NEUTRAL, id) ? 0 : 1);

export function toneText(v: number | null | undefined, good: Polarity = 1) {
  if (v == null || v === 0 || good === 0) return "text-ink";
  return v * good > 0 ? "text-good" : "text-bad";
}

export function toneBar(v: number, good: Polarity = 1) {
  return good === 0 ? "bg-ink-muted/60" : v * good >= 0 ? "bg-good" : "bg-bad";
}
