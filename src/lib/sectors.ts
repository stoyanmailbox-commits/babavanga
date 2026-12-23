// Average pay by sector of the economy.
import { getTable } from "./data";
import type { Locale } from "./i18n";
import { byYear } from "./years";

/** Average gross pay over the latest three months, highest first, with the change on the same months a year earlier. */
export function sectorPay(lang: Locale) {
  const t = getTable("wage-sector")!, months = t.periods.slice(-3), before = months.map((m) => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`);
  const mean = (v: Record<string, number>, of: string[]) => of.reduce((a, m) => a + v[m], 0) / of.length;
  const rows = t.rows.map((r) => ({ code: r.code, name: r.name[lang], pay: mean(r.values, months), year: (mean(r.values, months) / mean(r.values, before) - 1) * 100 })).sort((a, b) => b.pay - a.pay);
  return { rows, to: months[2], source: t.source };
}

/** The sectors people look up by year. */
export const SECTOR_YEARS = ["J", "P", "Q", "O", "C", "G"];
export function sectorYears() {
  const t = getTable("wage-sector")!;
  const each = SECTOR_YEARS.map((code) => {
    const v = t.rows.find((r) => r.code === code)!.values;
    return byYear(t.periods.filter((p) => v[p] !== undefined).map((p) => ({ period: p, value: v[p] })), "M", "mean");
  });
  return each[0].map((y) => ({ year: y.year, to: y.to, values: each.map((e) => e.find((x) => x.year === y.year)?.value ?? null) }));
}
