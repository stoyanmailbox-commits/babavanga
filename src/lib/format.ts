import { numberLocale, type Locale } from "./i18n";

const MONTHS = {
  bg: ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** "2025-Q3" → "Q3 2025" / "3 тр. 2025"; "2025-11" → "Nov 2025" / "ное 2025". */
export function formatPeriod(p: string, lang: Locale, short = false): string {
  const q = p.match(/^(\d{4})-Q([1-4])$/);
  if (q) return lang === "bg" ? `${q[2]} тр.${short ? "'" + q[1].slice(2) : " " + q[1]}` : `Q${q[2]}${short ? " '" + q[1].slice(2) : " " + q[1]}`;
  const m = p.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${MONTHS[lang][Number(m[2]) - 1]} ${short ? "'" + m[1].slice(2) : m[1]}`;
  return p;
}

const FULL = {
  bg: ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const QUARTER = { bg: ["първото", "второто", "третото", "четвъртото"], en: ["first", "second", "third", "fourth"] };

/** A period inside a sentence: "септември 2026 г.", "третото тримесечие на 2026 г.". */
export function periodWords(p: string, lang: Locale): string {
  const [y, rest] = p.split("-"), bg = lang === "bg", year = bg ? `${y} г.` : y;
  if (!rest) return year;
  if (rest[0] === "Q") return bg ? `${QUARTER.bg[Number(rest[1]) - 1]} тримесечие на ${year}` : `the ${QUARTER.en[Number(rest[1]) - 1]} quarter of ${year}`;
  return `${FULL[lang][Number(rest) - 1]} ${year}`;
}

/** Place in a ranking, for "място": 1-во, 2-ро, 3-то … 7-мо, 11-то, 21-во */
/** "15.05.2026" and "15 May 2026" from a date like 2026-05-15 */
export const fmtDate = (iso: string, lang: Locale) => (lang === "bg" ? iso.split("-").reverse().join(".") + " г." : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso)));

export const ordinal = (r: number) => `${r}-${r % 100 > 10 && r % 100 < 20 ? "то" : ({ 1: "во", 2: "ро", 7: "мо", 8: "мо" } as Record<number, string>)[r % 10] ?? "то"}`;

export const fmt = (v: number, lang: Locale, decimals = 0) =>
  new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(v);

export const fmtPct = (v: number, lang: Locale, decimals = 1) => {
  // sign of the rounded value, so −0.04 shows as "0,0%" not "−0,0%"
  const r = Math.round(v * 10 ** decimals) / 10 ** decimals;
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${fmt(Math.abs(r), lang, decimals)}%`;
};

/** 6437360 → "6,44 млн." / "6.44 million" */
export const fmtMillions = (v: number, lang: Locale, decimals = 2) => `${fmt(v / 1e6, lang, decimals)} ${lang === "bg" ? "млн." : "million"}`;
