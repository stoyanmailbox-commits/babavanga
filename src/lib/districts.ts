// One page per district: the figures people look up by place name.
import { getSeries, getTable } from "./data";
import type { Locale } from "./i18n";
import { DISTRICTS } from "./regions";
import { byYear } from "./years";

const slugOf = (code: string) => (code === "BG411" ? "sofia" : code === "BG412" ? "sofia-province" : DISTRICTS[code].en.toLowerCase().replaceAll(" ", "-"));
export const DISTRICT_PAGES = Object.keys(DISTRICTS).map((code) => ({ code, slug: slugOf(code) }));
export const districtBySlug = (slug: string) => DISTRICT_PAGES.find((d) => d.slug === slug);

/** "Област Русе", but the capital is just "София". */
export function districtName(code: string, lang: Locale): string {
  if (code === "BG411") return lang === "bg" ? "София" : "Sofia";
  if (code === "BG412") return lang === "bg" ? "Софийска област" : "Sofia Province";
  return lang === "bg" ? `Област ${DISTRICTS[code].bg}` : `${DISTRICTS[code].en} District`;
}

/** Cities whose house prices are measured on their own, by district. */
const CITY: Record<string, string> = { BG411: "sofia", BG421: "plovdiv", BG331: "varna", BG341: "burgas", BG323: "ruse", BG344: "stara-zagora" };

/** Average gross pay over the latest three months, with every district for the ranking. */
export function districtPay(code: string) {
  const t = getTable("wage-district")!, months = t.periods.slice(-3);
  const mean = (c: string) => months.reduce((a, p) => a + t.rows.find((r) => r.code === c)!.values[p], 0) / 3;
  const own = mean(code);
  return { value: own, rank: 1 + t.rows.filter((r) => mean(r.code) > own).length, of: t.rows.length, to: months[2] };
}

export function districtYears(code: string) {
  const rows = (id: string) => getTable(id)!.rows.find((r) => r.code === code)!.values;
  const pay = getTable("wage-district")!;
  const pays = new Map(byYear(pay.periods.filter((p) => rows("wage-district")[p] !== undefined).map((p) => ({ period: p, value: rows("wage-district")[p] })), "M", "mean").map((r) => [r.year, r]));
  const income = rows("income-district");
  const series = (id: string) => new Map(getSeries(`${id}-${code.toLowerCase()}`)!.observations.map((o) => [o.period, o.value]));
  const people = series("pop-district"), gdp = series("reg-gdp");
  return [...pays.keys()].map((year) => ({ year, pay: pays.get(year)!.value, to: pays.get(year)!.to, income: income[year] ?? null, people: people.get(year) ?? null, gdp: gdp.get(year) ?? null }));
}

export function districtTowns(code: string, lang: Locale) {
  const t = getTable("pop-municipality")!, now = t.periods.at(-1)!, then = String(Number(now) - 10);
  const list = t.rows
    .filter((r) => r.parent === code)
    .map((r) => ({ name: r.name[lang], now: r.values[now], change: r.values[then] ? (r.values[now] / r.values[then] - 1) * 100 : null }))
    .sort((a, b) => b.now - a.now);
  return { list, now, then };
}

export function districtHomes(code: string) {
  const city = CITY[code], s = city ? getSeries(`hpi-city-${city}-total`) : null;
  if (!s) return null;
  const last = s.observations.at(-1)!, ago = (n: number) => s.observations.find((o) => o.period === `${Number(last.period.slice(0, 4)) - n}${last.period.slice(4)}`)?.value;
  const change = (n: number) => (ago(n) ? (last.value / ago(n)! - 1) * 100 : null);
  return { id: s.id, period: last.period, year: change(1), five: change(5), ten: change(10) };
}
