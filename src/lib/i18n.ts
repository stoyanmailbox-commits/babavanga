/** The same page in the other language, for search engines. */
export const alternates = (path: string) => ({ languages: { bg: `/bg/${path}/`, en: `/en/${path}/` } });

export const locales = ["bg", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "bg";

export function isLocale(x: string): x is Locale {
  return (locales as readonly string[]).includes(x);
}

/** A string in both languages. Data files use the same shape. */
export type L10n = { bg: string; en: string };
export const t = (s: L10n, lang: Locale) => s[lang];

export const ui = {
  siteName: { bg: "babavanga", en: "babavanga" },
  tagline: {
    bg: "Жилища, ипотеки и строителство в България: данните на НСИ и БНБ, ясно подредени, и прогноза за следващата година.",
    en: "Housing, mortgages and construction in Bulgaria: NSI and BNB data laid out clearly, with a forecast for the year ahead.",
  },
  switchLang: { bg: "English", en: "Български" },
  themeLight: { bg: "Светла тема", en: "Light theme" },
  themeDark: { bg: "Тъмна тема", en: "Dark theme" },
  measured: { bg: "измерено", en: "measured" },
  forecast: { bg: "прогноза", en: "forecast" },
  range80: { bg: "80% вероятност", en: "80% likely" },
  range50: { bg: "50% вероятност", en: "50% likely" },
  source: { bg: "Източник", en: "Source" },
  updated: { bg: "Обновено", en: "Updated" },
  latest: { bg: "Последни данни", en: "Latest data" },
  disclaimerShort: {
    bg: "Прогнозата е статистическа екстраполация, не съвет. Бъдещето не е длъжно да я следва.",
    en: "The forecast is a statistical extrapolation, not advice. The future is under no obligation to follow it.",
  },
} satisfies Record<string, L10n>;

export const numberLocale = (lang: Locale) => (lang === "bg" ? "bg-BG" : "en-GB");
