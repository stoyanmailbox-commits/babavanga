// What search engines and link previews see: titles, descriptions, canonical addresses, sitemap.
import type { Metadata } from "next";
import { changeText } from "@/components/SeriesPanel";
import { headline } from "./cards";
import { getSeries, getTable, lastUpdated } from "./data";
import { fmt, fmtPct, periodWords } from "./format";
import { locales, ui, type L10n, type Locale } from "./i18n";
import { siteUrl } from "./site";
import { TOOLS, wagesEurope, type ToolSlug } from "./tools";
import { topics, type Topic } from "./topics";
import { DISTRICT_PAGES, districtName, districtPay, districtYears } from "./districts";
import { minWageNext, minWageNow } from "./minwage";
import { COMING_RULES, net } from "./pay";
import { CITIES, cityBySlug, cityChange, cityHpi } from "./cities";
import { shareImage } from "./og";
import type { How } from "./years";

/** Under review: pages stay out of search engines until ALLOW_INDEXING=true is set at build time. */
export const robotsMeta: Metadata["robots"] = process.env.ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false };

/** Address of a page on the live site; `path` is "" for the homepage, else "housing", "tools/pay"… */
export const pageUrl = (lang: Locale, path: string) => new URL(`${lang}/${path ? `${path}/` : ""}`, siteUrl).href;

/** Every version of a page. Readers of other languages get the English one. */
export const languages = (path: string) => ({ bg: pageUrl("bg", path), en: pageUrl("en", path), "x-default": pageUrl("en", path) });

/** Page titles in the words people search with; {y} is the year of the latest figure. The site name is added after them. */
const TOPIC_TITLES: Record<string, L10n> = {
  housing: { bg: "Цени на жилищата в България {y} и ипотеки", en: "House prices in Bulgaria {y} and mortgages" },
  prices: { bg: "Инфлация в България {y} и по години", en: "Inflation in Bulgaria {y} and by year" },
  wages: { bg: "Средна заплата в България {y}: по области и години", en: "Average salary in Bulgaria {y}: by district and year" },
  savings: { bg: "Спестявания, лихви по депозити и кредити {y}", en: "Savings, deposit rates and loans in Bulgaria {y}" },
  pensions: { bg: "Пенсии в България: брой пенсионери и разходи", en: "Pensions in Bulgaria: pensioners and spending" },
  living: { bg: "Бедност в България: праг, дял и лишения", en: "Poverty in Bulgaria: rates and living conditions" },
  finance: { bg: "Държавен дълг на България {y} и по години", en: "Bulgaria's government debt {y} and by year" },
  population: { bg: "Население на България {y}, раждаемост по години", en: "Population of Bulgaria {y} and births by year" },
  family: { bg: "Бракове, разводи и семейства в България", en: "Marriage, divorce and families in Bulgaria" },
  health: { bg: "Продължителност на живота в България по години", en: "Life expectancy in Bulgaria by year" },
  education: { bg: "Образование в България: ученици и висшисти", en: "Education in Bulgaria: pupils and graduates" },
  safety: { bg: "Загинали на пътя по години и престъпност", en: "Road deaths in Bulgaria by year, and crime" },
  environment: { bg: "Качество на въздуха и отпадъци в България", en: "Air quality and waste in Bulgaria" },
  transport: { bg: "Брой автомобили в България по години", en: "Cars in Bulgaria by year, and electric vehicles" },
  digital: { bg: "Интернет и онлайн услуги в България", en: "Internet use and online services in Bulgaria" },
  culture: { bg: "Кина, театри, музеи и книги в България", en: "Cinemas, theatres, museums and books in Bulgaria" },
  labour: { bg: "Безработица в България {y} и по години", en: "Unemployment in Bulgaria {y} and by year" },
  regions: { bg: "БВП и безработица по области и райони", en: "Bulgaria's districts: GDP and unemployment" },
  trade: { bg: "Износ и внос на България {y}", en: "Bulgaria's exports and imports {y}" },
  industry: { bg: "Промишлено производство в България {y}", en: "Industrial production in Bulgaria {y}" },
  science: { bg: "Наука и технологии в България: пари и хора", en: "Science and technology in Bulgaria" },
  energy: { bg: "Цена на тока и производство на енергия", en: "Electricity prices and power generation in Bulgaria" },
  agriculture: { bg: "Реколта, цени на земята и животни в България", en: "Harvests, land prices and livestock in Bulgaria" },
  tourism: { bg: "Туризъм в България {y}: нощувки и туристи", en: "Tourism in Bulgaria {y}: nights and visitors" },
};

/** Topics with a page of their own have no lead to borrow. */
const TOPIC_ABOUT: Record<string, L10n> = {
  housing: { bg: "Цени по градове, сделки, наеми, лихви по ипотеките и прогноза за година напред.", en: "Prices by city, sales, rents, mortgage rates and a forecast for the year ahead." },
  wages: { bg: "Заплати по области и браншове, бруто и чисто (нето), и какво се купува с тях.", en: "Pay by district and sector, gross and take-home, and what it buys." },
  population: { bg: "Раждания, смъртност, миграция и население по области.", en: "Births, deaths, migration and population by district." },
  tourism: { bg: "Нощувки по месеци и области, откъде идват гостите и какъв сезон се очаква.", en: "Nights by month and district, where guests come from, and the season ahead." },
};

const TOOL_TITLES: Record<ToolSlug, L10n> = {
  pay: { bg: "Голяма ли е заплатата ми? Сравнение с другите", en: "Is my salary good in Bulgaria? Compare with others" },
  "net-salary": { bg: "Калкулатор заплата {y}: бруто и нето", en: "Bulgarian salary calculator {y}: gross to net" },
  taxes: { bg: "Калкулатор: данъци и осигуровки върху заплатата", en: "Bulgarian tax and social security calculator" },
  raise: { bg: "Увеличение на заплатата и инфлация: калкулатор", en: "Pay raise against inflation: calculator" },
  "money-then": { bg: "Калкулатор за инфлация за период, левове и евро", en: "Bulgarian inflation calculator, 2000 to today" },
  inflation: { bg: "Калкулатор за лична инфлация", en: "Personal inflation calculator for Bulgaria" },
  savings: { bg: "Калкулатор: спестявания и инфлация", en: "Savings and inflation calculator for Bulgaria" },
  home: { bg: "Калкулатор: какво жилище и кредит мога да си позволя", en: "What home can I afford in Bulgaria? Calculator" },
  retirement: { bg: "Кога ще се пенсионирам? Калкулатор и таблица {y}", en: "Bulgarian retirement age {y}: calculator and table" },
  district: { bg: "Сравнение на областите: заплати, доходи, население", en: "Compare Bulgaria's districts: pay, incomes, people" },
  household: { bg: "Доход на домакинството: къде сме спрямо другите?", en: "Household income in Bulgaria: where do we stand?" },
  generation: { bg: "Колко души са родени през моята година?", en: "How many people in Bulgaria share my birth year?" },
};

/** How a topic's main series becomes one figure a year, where that is not an average, and other series people look up by year. */
export const YEARLY: Record<string, { how?: How; also?: { id: string; how: How }[] }> = {
  savings: { how: "end" },
  finance: { how: "end", also: [{ id: "fin-debt-eur", how: "end" }] },
  population: { also: [{ id: "pop-births", how: "mean" }] },
  labour: { also: [{ id: "gdp-growth", how: "mean" }] },
};

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "Цени на жилищата: +15,3% за година (третото тримесечие на 2026 г.)." */
function answer(t: Topic, lang: Locale) {
  const { s, obs, show } = headline(t, lang);
  const last = obs.at(-1)!, label = t.headline.label[lang], when = periodWords(last.period, lang);
  if (t.headline.mode === "level") {
    // "15,2% от хората…" and "6,4 млн. души…" read as a sentence, "държавен дълг" needs the figure after it
    const runsOn = /^(от|за|of|per|души|people|леки|passenger|преждевременни|early) /.test(label);
    return runsOn ? `${show(last.value)} ${label} (${when}).` : `${upper(label)}: ${show(last.value)} (${when}).`;
  }
  const c = changeText({ ...s, observations: obs }, 1, lang);
  return c ? `${upper(label)}: ${c.text} ${lang === "bg" ? "за една година" : "in a year"} (${when}).` : "";
}

export function topicSeo(t: Topic, lang: Locale) {
  const year = headline(t, lang).obs.at(-1)!.period.slice(0, 4);
  return {
    title: TOPIC_TITLES[t.slug][lang].replace("{y}", year),
    description: `${answer(t, lang)} ${(t.lead ?? TOPIC_ABOUT[t.slug])[lang]}`.trim(),
  };
}

export const toolSeo = (slug: ToolSlug, lang: Locale) => ({ title: TOOL_TITLES[slug][lang].replace("{y}", COMING_RULES.at(-1)!.from.slice(0, 4)), description: TOOLS.find((t) => t.slug === slug)!.lead[lang] });

export function districtSeo(code: string, lang: Locale) {
  const p = districtPay(code), name = districtName(code, lang), y = p.to.slice(0, 4), people = districtYears(code).find((r) => r.people)!.people!;
  return lang === "bg"
    ? { title: `${name}: средна заплата ${y} и население`, description: `Средна заплата (${periodWords(p.to, lang)}): €${fmt(p.value, lang)} бруто, €${fmt(net(p.value), lang)} чисто (нето). Население: ${fmt(people, lang)} души. Доходи, БВП и данни по години и общини.` }
    : { title: `${name}: average salary ${y}, population`, description: `Average pay: €${fmt(p.value, lang)} gross, €${fmt(net(p.value), lang)} take-home (${periodWords(p.to, lang)}). Population: ${fmt(people, lang)}. Incomes, GDP and figures by year and municipality.` };
}

export function minWageSeo(lang: Locale) {
  const now = minWageNow(), next = minWageNext(), w = next ?? now, y = w.from.slice(0, 4), e = (v: number) => `€${fmt(v, lang)}`;
  const was = next ? (lang === "bg" ? ` Сега е ${e(now.gross)}.` : ` It is ${e(now.gross)} now.`) : "";
  return lang === "bg"
    ? { title: `Минимална заплата ${y}: бруто, нето и по години`, description: `Минималната заплата от ${periodWords(w.from, lang)} е ${e(w.gross)} бруто и ${e(net(w.gross))} чисто (нето).${was} Размерът по години от 1999 г. насам.` }
    : { title: `Minimum wage in Bulgaria ${y}: gross, net, by year`, description: `The minimum wage from ${periodWords(w.from, lang)} is ${e(w.gross)} gross and ${e(net(w.gross))} take-home.${was} The amount by year since 1999.` };
}

export function citySeo(slug: string, lang: Locale) {
  const c = cityBySlug(slug)!, s = cityHpi(slug), last = s.observations.at(-1)!, end = s.forecast?.points.at(-1);
  const year = fmtPct(cityChange(slug, 1)!, lang), five = fmtPct(cityChange(slug, 5)!, lang, 0), y = last.period.slice(0, 4), next = end?.period.slice(0, 4);
  return lang === "bg"
    ? { title: `Цени на имотите ${c.in.bg} ${y}${next ? ` и прогноза ${next}` : ""}`, description: `Цените на жилищата ${c.in.bg}: ${year} за година и ${five} за пет години (${periodWords(last.period, lang)}). Ново и старо строителство, сделки, промяна по години и прогноза.` }
    : { title: `House prices ${c.in.en} ${y}${next ? ` and ${next} forecast` : ""}`, description: `House prices ${c.in.en}: ${year} in a year and ${five} in five years (${periodWords(last.period, lang)}). New and existing homes, sales, changes by year and a forecast.` };
}

export function wagesEuropeSeo(lang: Locale) {
  const { rows, quarter } = wagesEurope(), y = quarter.slice(0, 4), at = (c: string) => `€${fmt(rows.find((r) => r.code === c)!.gross, lang)}`;
  return lang === "bg"
    ? { title: `Средна заплата в Европа ${y} по държави, бруто и нето`, description: `България ${at("BG")}, Румъния ${at("RO")}, Германия ${at("DE")} бруто на месец. Средните заплати в ЕС, колко остава чисто (нето) и какво се купува с тях.` }
    : { title: `Average salary in Europe ${y} by country, gross and net`, description: `Bulgaria ${at("BG")}, Romania ${at("RO")}, Germany ${at("DE")} gross a month. Average pay in EU countries, what is left after tax and what it buys.` };
}

export function townsSeo(lang: Locale) {
  const t = getTable("pop-municipality")!, y = t.periods.at(-1)!, n = t.rows.length;
  const top = t.rows.map((r) => ({ name: r.name[lang], v: r.values[y] })).sort((a, b) => b.v - a.v).slice(1, 4).map((r) => `${r.name} ${fmt(r.v, lang)}`).join(", ");
  return lang === "bg"
    ? { title: `Население по общини и градове в България ${y}`, description: `Всички ${n} общини, подредени по население, и как се променя то. След столицата: ${top}.` }
    : { title: `Population of Bulgaria's cities and municipalities ${y}`, description: `All ${n} municipalities by population, and how it is changing. After the capital: ${top}.` };
}

/** The full head of one page. Next merges these fields shallowly, so each page states all of them. */
export function pageMeta(lang: Locale, path: string, { title, description }: { title: string; description: string }, wholeTitle = false): Metadata {
  return {
    title: wholeTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: pageUrl(lang, path), languages: languages(path) },
    openGraph: {
      type: "website",
      siteName: ui.siteName[lang],
      title,
      description,
      url: pageUrl(lang, path),
      locale: lang === "bg" ? "bg_BG" : "en_GB",
      images: [{ url: `og/${shareImage(lang, path)}`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const topicMeta = (slug: string, lang: Locale) => pageMeta(lang, slug, topicSeo(topics.find((t) => t.slug === slug)!, lang));

/** All pages, with the day their figures last changed where that is known. */
export function sitemapPages(): { path: string; changed?: string }[] {
  const changed = (t: Topic) =>
    [t.headline.series, ...(t.sections ?? []).flatMap((s) => s.series ?? [])]
      .flatMap((id) => getSeries(id)?.fetchedAt ?? [])
      .sort()
      .at(-1);
  return [
    { path: "", changed: lastUpdated() ?? undefined },
    ...topics.map((t) => ({ path: t.slug, changed: changed(t) })),
    { path: "minimum-wage", changed: getTable("min-wage")!.fetchedAt },
    { path: "wages-europe", changed: getTable("pay-eu-growth")!.fetchedAt },
    { path: "population/municipalities", changed: getTable("pop-municipality")!.fetchedAt },
    ...CITIES.map((c) => ({ path: `housing/${c.slug}`, changed: cityHpi(c.slug).fetchedAt })),
    ...DISTRICT_PAGES.map((d) => ({ path: `regions/${d.slug}`, changed: getTable("wage-district")!.fetchedAt })),
    { path: "tools" },
    ...TOOLS.map((t) => ({ path: `tools/${t.slug}` })),
    { path: "methodology" },
  ];
}

export const allPages = () => sitemapPages().flatMap((p) => locales.map((lang) => ({ ...p, lang })));
