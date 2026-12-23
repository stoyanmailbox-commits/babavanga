// The size of the economy: in total, per person, and against the rest of the EU.
import { getSeries, getTable } from "./data";

export function gdpYears() {
  const at = (id: string) => new Map(getSeries(id)!.observations.map((o) => [o.period, o.value]));
  const person = at("reg-gdp"), real = at("gdp-real"), eu = at("reg-gdp-eu");
  return getSeries("gdp-total")!.observations.map((o) => ({ year: o.period, total: o.value, person: person.get(o.period) ?? null, real: real.get(o.period) ?? null, eu: eu.get(o.period) ?? null })).reverse();
}

/** GDP per person in euro, highest first. */
export function gdpEurope() {
  const t = getTable("country-facts")!, rows = t.rows.filter((r) => r.code.endsWith("_GDP"));
  const year = t.periods.findLast((p) => rows.every((r) => r.values[p] !== undefined))!;
  return { year, rows: rows.map((r) => ({ code: r.code.replace(/_GDP$/, ""), v: r.values[year] })).sort((a, b) => b.v - a.v), source: t.source };
}

/** Minimum wages across the EU, highest first; `buys` is what each is worth at Bulgarian prices. */
export function minWagesEurope() {
  const t = getTable("min-wage-eu")!, at = t.periods.at(-1)!, prices = getTable("price-levels")!, priceYear = prices.periods.at(-1)!;
  const level = (c: string) => prices.rows.find((r) => r.code === c)!.values[priceYear];
  // a country that has not reported yet stays at its last amount
  const rows = t.rows.map((r) => ({ code: r.code, v: r.values[at] ?? r.values[t.periods[0]] })).map((r) => ({ ...r, buys: (r.v * level("BG")) / level(r.code) })).sort((a, b) => b.v - a.v);
  return { rows, at, priceYear, source: t.source, prices: prices.source };
}
