/** Pay in Bulgaria against the EU: names, and the maths of moving a salary across a border. */
import { fmt } from "./format";
import type { L10n, Locale } from "./i18n";
import type { Points } from "./pay";

/** Eurostat code → name. The EU average first. */
export const EU: Record<string, L10n> = {
  EU27_2020: { bg: "ЕС", en: "EU" },
  AT: { bg: "Австрия", en: "Austria" },
  BE: { bg: "Белгия", en: "Belgium" },
  BG: { bg: "България", en: "Bulgaria" },
  DE: { bg: "Германия", en: "Germany" },
  EL: { bg: "Гърция", en: "Greece" },
  DK: { bg: "Дания", en: "Denmark" },
  EE: { bg: "Естония", en: "Estonia" },
  IE: { bg: "Ирландия", en: "Ireland" },
  ES: { bg: "Испания", en: "Spain" },
  IT: { bg: "Италия", en: "Italy" },
  CY: { bg: "Кипър", en: "Cyprus" },
  LV: { bg: "Латвия", en: "Latvia" },
  LT: { bg: "Литва", en: "Lithuania" },
  LU: { bg: "Люксембург", en: "Luxembourg" },
  MT: { bg: "Малта", en: "Malta" },
  NL: { bg: "Нидерландия", en: "Netherlands" },
  PL: { bg: "Полша", en: "Poland" },
  PT: { bg: "Португалия", en: "Portugal" },
  RO: { bg: "Румъния", en: "Romania" },
  SK: { bg: "Словакия", en: "Slovakia" },
  SI: { bg: "Словения", en: "Slovenia" },
  HU: { bg: "Унгария", en: "Hungary" },
  FI: { bg: "Финландия", en: "Finland" },
  FR: { bg: "Франция", en: "France" },
  HR: { bg: "Хърватия", en: "Croatia" },
  CZ: { bg: "Чехия", en: "Czechia" },
  SE: { bg: "Швеция", en: "Sweden" },
};
export const EU_AVERAGE = "EU27_2020";

/** the euro area as a whole, for figures only the European Central Bank has */
export const EURO_AREA = "EA";
export const isAverage = (code: string) => code === EU_AVERAGE || code === EURO_AREA;

/** "в Германия", "във Франция"; "in Germany", "in the EU" */
export function inPlace(code: string, lang: Locale): string {
  if (code === EURO_AREA) return lang === "bg" ? "в еврозоната" : "in the euro area";
  const name = EU[code][lang];
  if (lang === "bg") return `${/^[ВФ]/.test(name) ? "във" : "в"} ${name}`;
  return `in ${code === EU_AVERAGE || code === "NL" ? "the " : ""}${name}`;
}
/** Name in a list: "Средно за ЕС", "Германия" */
export function placeName(code: string, lang: Locale): string {
  if (code === EURO_AREA) return lang === "bg" ? "Средно за еврозоната" : "Euro area average";
  if (code === EU_AVERAGE) return lang === "bg" ? "Средно за ЕС" : "EU average";
  return EU[code][lang];
}

/** "3,6 пъти повече", "с 20% повече", with the words for more and less that fit the sentence. */
export function against(lang: Locale, ratio: number, more: string, less: string, same: string): string {
  const p = Math.round((ratio - 1) * 100);
  if (Math.abs(p) < 1) return same;
  if (ratio >= 1.95) return lang === "bg" ? `${fmt(ratio, lang, 1)} пъти ${more}` : `${fmt(ratio, lang, 1)} times ${more === "more" ? "as much" : "as high"}`;
  return lang === "bg" ? `с ${Math.abs(p)}% ${p > 0 ? more : less}` : `${Math.abs(p)}% ${p > 0 ? more : less}`;
}

export type Country = {
  code: string;
  /** gross monthly pay of full-time workers today */
  points: Points;
  average: number;
  /** what €1 there is worth in Bulgarian prices */
  worth: number;
  /** gross pay and take-home pay of a single person, lowest first */
  tax: { gross: number; net: number }[];
};

/** Gross monthly pay → take-home in that country, for a single person without children. */
export function netIn(c: Country, gross: number): number {
  const t = c.tax, first = t[0], last = t.at(-1)!;
  // below the lowest published case the same share is taken; above the highest, each euro is taxed like the last ones
  if (gross <= first.gross) return (gross * first.net) / first.gross;
  let i = 1;
  while (i < t.length - 1 && gross > t[i].gross) i++;
  const a = t[i - 1], b = gross > last.gross ? last : t[i];
  return a.net + ((gross - a.gross) * (b.net - a.net)) / (b.gross - a.gross);
}

/** Pay in a country as the reader wants to see it: gross or take-home, in plain euro or in Bulgarian prices. */
export const seen = (c: Country, gross: number, mode: "gross" | "net", real: boolean) => (mode === "net" ? netIn(c, gross) : gross) * (real ? c.worth : 1);
