// The six cities whose house prices are measured on their own, one page each.
import { getSeries, getTable } from "./data";
import type { L10n, Locale } from "./i18n";
import { byYear } from "./years";

/** `in` carries the right preposition: "във Варна". */
export const CITIES: { slug: string; district: string; name: L10n; in: L10n }[] = [
  { slug: "sofia", district: "BG411", name: { bg: "София", en: "Sofia" }, in: { bg: "в София", en: "in Sofia" } },
  { slug: "plovdiv", district: "BG421", name: { bg: "Пловдив", en: "Plovdiv" }, in: { bg: "в Пловдив", en: "in Plovdiv" } },
  { slug: "varna", district: "BG331", name: { bg: "Варна", en: "Varna" }, in: { bg: "във Варна", en: "in Varna" } },
  { slug: "burgas", district: "BG341", name: { bg: "Бургас", en: "Burgas" }, in: { bg: "в Бургас", en: "in Burgas" } },
  { slug: "ruse", district: "BG323", name: { bg: "Русе", en: "Ruse" }, in: { bg: "в Русе", en: "in Ruse" } },
  { slug: "stara-zagora", district: "BG344", name: { bg: "Стара Загора", en: "Stara Zagora" }, in: { bg: "в Стара Загора", en: "in Stara Zagora" } },
];
export const cityBySlug = (slug: string) => CITIES.find((c) => c.slug === slug);
export const cityOf = (district: string) => CITIES.find((c) => c.district === district);

export const cityHpi = (slug: string, kind: "total" | "new" | "existing" = "total") => getSeries(`hpi-city-${slug}-${kind}`)!;

/** % change of the latest quarter on the same one `years` earlier. */
export function cityChange(slug: string, years: number): number | null {
  const o = cityHpi(slug).observations, last = o.at(-1)!;
  const then = o.find((x) => x.period === `${Number(last.period.slice(0, 4)) - years}${last.period.slice(4)}`);
  return then ? (last.value / then.value - 1) * 100 : null;
}

/** % change on the year before, for all, new and existing homes. */
export function cityYears(slug: string) {
  const change = (kind: "total" | "new" | "existing") => new Map(byYear(cityHpi(slug, kind).observations, "Q", "mean").map((r) => [r.year, r.before ? (r.value / r.before - 1) * 100 : null]));
  const fresh = change("new"), old = change("existing");
  return byYear(cityHpi(slug).observations, "Q", "mean")
    .map((r) => ({ year: r.year, to: r.to, total: r.before ? (r.value / r.before - 1) * 100 : null, new: fresh.get(r.year) ?? null, existing: old.get(r.year) ?? null }))
    .filter((r) => r.total !== null);
}

/** Cities by growth over the last year, fastest first. */
export const cityRanking = (lang: Locale) => CITIES.map((c) => ({ slug: c.slug, name: c.name[lang], year: cityChange(c.slug, 1), five: cityChange(c.slug, 5), ten: cityChange(c.slug, 10) })).sort((a, b) => (b.year ?? -99) - (a.year ?? -99));

/** How likely prices are to be lower at the end of the forecast, in words; `falls` is out of 100. */
export function fallVerdict(falls: number, lang: Locale): string {
  const bg = lang === "bg";
  if (falls <= 20) return bg ? "Малко вероятно." : "Unlikely.";
  if (falls < 45) return bg ? "По-вероятно не, но не е сигурно." : "Probably not, but it is not certain.";
  if (falls <= 55) return bg ? "Шансът е почти наравно." : "It is close to even.";
  return bg ? "По-вероятно да." : "More likely than not.";
}

/** Growth in a city's house prices and in its district's average pay, over the same quarters. */
export function cityAgainstPay(slug: string, years: number) {
  const c = cityBySlug(slug)!, q = cityHpi(slug).observations.at(-1)!.period, first = Number(q.at(-1)) * 3 - 2;
  const pay = getTable("wage-district")!.rows.find((r) => r.code === c.district)!.values;
  const mean = (y: number) => {
    const v = [0, 1, 2].map((i) => pay[`${y}-${String(first + i).padStart(2, "0")}`]);
    return v.every((x) => x !== undefined) ? v.reduce((a, b) => a + b, 0) / 3 : null;
  };
  const now = mean(Number(q.slice(0, 4))), then = mean(Number(q.slice(0, 4)) - years), price = cityChange(slug, years);
  return now && then && price !== null ? { years, price, pay: (now / then - 1) * 100 } : null;
}
