// Build-time data for the calculators: small plain objects handed to client components.
import { agesAbroad, factsAbroad, incomeAbroad, loansAbroad, pensionAbroad, pricesAbroad, raiseAbroad, savingsAbroad, taxAbroad, type CountryFacts, type TaxAbroad } from "./abroad";
import { getSeries, getTable } from "./data";
import { GROUPS, type Group } from "./basket";
import { EU, EU_AVERAGE, netIn, type Country } from "./europe";
import { limitsIn } from "./loan";
import { BUILD_MONTH, PAYROLL, net, payPoints, type PaySurvey, type Points, valueAt } from "./pay";
import { formatPeriod } from "./format";
import { minWageNow } from "./minwage";
import type { Locale } from "./i18n";
import { DISTRICTS } from "./regions";
import type { Sex } from "./retire";
import type { Table } from "./series";

export const TOOLS = [
  {
    slug: "pay",
    title: { bg: "Къде съм със заплатата си?", en: "Where does my pay put me?" },
    lead: { bg: "Въведете заплатата си и вижте колко хора получават по-малко от вас, в България и в другите държави от ЕС.", en: "Enter your pay and see how many people earn less than you, in Bulgaria and in the other EU countries." },
    /** short label for the menu */
    short: { bg: "Заплатата ми", en: "My pay" },
  },
  {
    slug: "taxes",
    title: { bg: "Колко ми взима държавата?", en: "How much does the state take?" },
    lead: { bg: "Осигуровки, данък върху дохода, ДДС и акциз, събрани в един процент. И за какво отиват.", en: "Contributions, income tax, VAT and excise added up into one percentage. And what they pay for." },
    short: { bg: "Моите данъци", en: "My taxes" },
  },
  {
    slug: "net-salary",
    title: { bg: "Колко остава чисто (нето) от заплатата?", en: "How much of my pay do I take home?" },
    lead: { bg: "От бруто към нето и обратно: осигуровки, данък и колко струвате на работодателя.", en: "From gross to net and back: contributions, tax and what you cost the employer." },
    short: { bg: "Бруто и нето", en: "Gross and net" },
  },
  {
    slug: "raise",
    title: { bg: "Изпревари ли увеличението ми цените?", en: "Did my raise beat prices?" },
    lead: { bg: "Старата и новата заплата срещу инфлацията между двете.", en: "Your old and new pay against the inflation in between." },
    short: { bg: "Увеличение и инфлация", en: "Raise and inflation" },
  },
  {
    slug: "inflation",
    title: { bg: "Каква е моята инфлация?", en: "What is my own inflation?" },
    lead: { bg: "Подредете разходите си и вижте дали вашият живот поскъпва повече от средното.", en: "Set your own spending and see whether your life is getting dearer faster than average." },
    short: { bg: "Моята инфлация", en: "My inflation" },
  },
  {
    slug: "money-then",
    title: { bg: "Колко са днес парите от тогава?", en: "What is money from back then worth today?" },
    lead: { bg: "Въведете сума и два месеца и вижте колко са се променили цените между тях, в левове и в евро.", en: "Enter an amount and two months to see how much prices changed between them, in lev and in euro." },
    short: { bg: "Инфлация за период", en: "Inflation over a period" },
  },
  {
    slug: "savings",
    title: { bg: "Колко се стопиха спестяванията ми?", en: "How much did my savings melt?" },
    lead: { bg: "Какво купуват днес парите, които сте оставили вкъщи, по сметка или на депозит.", en: "What money left at home, in an account or on deposit buys today." },
    short: { bg: "Спестяванията ми", en: "My savings" },
  },
  {
    slug: "home",
    title: { bg: "Какво жилище мога да си позволя?", en: "What home can I afford?" },
    lead: { bg: "Най-високата цена, за която доходът и спестяванията ви стигат по правилата за жилищни кредити.", en: "The highest price your income and savings can carry under the home-loan rules." },
    short: { bg: "Жилище с кредит", en: "Home with a loan" },
  },
  {
    slug: "retirement",
    title: { bg: "Кога ще се пенсионирам?", en: "When will I retire?" },
    lead: { bg: "Най-ранната дата според възрастта и стажа ви и колко години остават след нея.", en: "The earliest date by your age and contributions, and how many years come after it." },
    short: { bg: "Моята пенсия", en: "My retirement" },
  },
  {
    slug: "district",
    title: { bg: "Как е моята област?", en: "How is my district doing?" },
    lead: { bg: "Заплати, доходи, население, строеж и туризъм: вашата област сред всичките 28.", en: "Pay, incomes, population, building and tourism: your district among all 28." },
    short: { bg: "Моята област", en: "My district" },
  },
  {
    slug: "household",
    title: { bg: "Колко добре живее домът ми?", en: "How well off is my household?" },
    lead: { bg: "Доходът на целия дом, преизчислен според броя хора, спрямо всички в България.", en: "Your whole household's income, adjusted for its size, against everyone in Bulgaria." },
    short: { bg: "Доходът на дома", en: "Household income" },
  },
  {
    slug: "generation",
    title: { bg: "Колко сме от моя випуск?", en: "How many were born with me?" },
    lead: { bg: "Въведете годината, в която сте родени: колко сте били, колко сте днес в България и колко са по-млади от вас.", en: "Enter your birth year: how many were born, how many live in Bulgaria today, and how many are younger." },
    short: { bg: "Моят випуск", en: "My birth year" },
  },
] as const;
export type ToolSlug = (typeof TOOLS)[number]["slug"];
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);

const table = (id: string): Table => {
  const t = getTable(id);
  if (!t) throw new Error(`missing table ${id}: run npm run ingest`);
  return t;
};
const obs = (id: string) => {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  return s.observations;
};
const cell = (t: Table, code: string, period: string) => {
  const v = t.rows.find((r) => r.code === code)?.values[period];
  if (v === undefined) throw new Error(`${t.id}: no ${code} for ${period}`);
  return v;
};
const survey = (t: Table, year: string): PaySurvey => ({ p10: cell(t, "P10", year), median: cell(t, "MED", year), p90: cell(t, "P90", year), lowShare: cell(t, "S2_SHARE", year) });

export type Payload = { code: string; name: string; value: number };
export type PayData = {
  points: Points;
  /** latest month of the average wage the estimate is moved to */
  period: string;
  surveyYear: string;
  growthPct: number;
  average: number;
  /** pay of the middle worker, to the nearest 10 €: what the tools open with */
  typical: number;
  minWage: number;
  /** averages of groups in today's money (survey averages × wage growth) */
  groups: { education: Payload[]; sex: Payload[] };
  europe: Country[];
  sectors: Payload[];
  districts: Payload[];
  /** method applied to the 2018 survey, against what the 2022 survey then found */
  check: { from: string; to: string; rows: { label: string; estimate: number; actual: number }[] };
};

/** Average of the last three months, to even out bonuses. */
const lastThree = (t: Table, code: string) => {
  const v = t.periods.slice(-3).map((p) => t.rows.find((r) => r.code === code)?.values[p]);
  return v.every((x) => x !== undefined) ? (v as number[]).reduce((a, b) => a + b, 0) / 3 : NaN;
};

export function payData(lang: Locale): PayData {
  const bg = lang === "bg";
  const t = table("pay-spread"), mw = table("min-wage");
  const wage = new Map(obs("wage-month").map((o) => [o.period, o.value]));
  const year = t.periods.at(-1)!, prev = t.periods.at(-2)!;
  const period = [...wage.keys()].at(-1)!;
  // same month then and now, so bonuses and seasons cancel out; the survey itself is for October
  const growth = wage.get(period)! / wage.get(`${year}-${period.slice(5)}`)!;
  const minThen = cell(mw, "BG", `${year}-S2`), minNow = minWageNow().gross;
  const back = payPoints(survey(t, prev), wage.get(`${year}-10`)! / wage.get(`${prev}-10`)!);
  const actual = survey(t, year);
  const group = (code: string, name: string) => ({ code, name, value: cell(t, `MEAN_${code}`, year) * growth });
  const options = (x: Table) =>
    x.rows
      .map((r) => ({ code: r.code, name: r.name[lang], value: lastThree(x, r.code) }))
      .filter((r) => Number.isFinite(r.value))
      .sort((a, b) => a.name.localeCompare(b.name, lang));
  const points = payPoints(actual, growth, { then: minThen, now: minNow });
  return {
    points,
    typical: Math.round(valueAt(points, 0.5) / 10) * 10,
    period,
    surveyYear: year,
    growthPct: (growth - 1) * 100,
    average: wage.get(period)!,
    minWage: minNow,
    groups: {
      education: [group("ED0-2", bg ? "Основно или по-ниско" : "Lower secondary or less"), group("ED3_4", bg ? "Средно" : "Upper secondary"), group("ED5-8", bg ? "Висше" : "Degree")],
      sex: [group("F", bg ? "Жени" : "Women"), group("M", bg ? "Мъже" : "Men")],
    },
    europe: europeData().countries,
    sectors: options(table("wage-sector")),
    districts: options(table("wage-district")),
    check: {
      from: prev,
      to: year,
      rows: [
        { label: bg ? "най-ниските 10% са под" : "lowest 10% are below", estimate: back[0].value, actual: actual.p10 },
        { label: bg ? "половината са под" : "half are below", estimate: back[2].value, actual: actual.median },
        { label: bg ? "най-високите 10% са над" : "highest 10% are above", estimate: back[3].value, actual: actual.p90 },
      ],
    },
  };
}

/** A couple on typical pay: what the two take home in a month, to the nearest 10 €. */
export const typicalCouple = () => Math.round((2 * net(payData("bg").typical)) / 10) * 10;

const CURRENCY: Record<string, string> = { CZ: "CZK", DK: "DKK", HU: "HUF", PL: "PLN", RO: "RON", SE: "SEK" };

/** Full-time pay in every EU country and the EU as a whole, moved from the survey to the latest quarter. Bulgaria is left out: it has better data of its own. */
export function europeData(): { countries: Country[]; quarter: string; surveyYear: string; taxYear: string; priceYear: string; /** countries without a figure for that quarter, and their last one */ behind: { code: string; last: string }[]; /** Bulgaria from the same survey, for lists that must compare like with like */ home: Country } {
  const pay = table("pay-eu"), index = table("pay-eu-growth"), fx = table("fx-quarter"), tax = table("pay-eu-tax"), prices = table("price-levels");
  const [surveyYear, taxYear, priceYear] = [pay, tax, prices].map((t) => t.periods.at(-1)!);
  const codes = Object.keys(EU).filter((c) => c !== "BG");
  const row = (c: string) => index.rows.find((r) => r.code === c)!.values;
  // most countries report for the newest quarter; one that has fallen behind is carried on with the EU's growth
  const quarter = index.periods.findLast((q) => row(EU_AVERAGE)[q] !== undefined && codes.filter((c) => row(c)[q] !== undefined).length >= codes.length * 0.8 && fx.rows.every((r) => r.values[q] !== undefined))!;
  const wage = (c: string, q: string) => {
    const own = row(c);
    if (own[q] !== undefined) return own[q];
    const last = index.periods.findLast((p) => p < q && own[p] !== undefined)!;
    return (own[last] * cell(index, EU_AVERAGE, q)) / cell(index, EU_AVERAGE, last);
  };
  const behind = codes.filter((c) => row(c)[quarter] === undefined).map((code) => ({ code, last: index.periods.findLast((p) => p < quarter && row(code)[p] !== undefined)! }));
  /** wages in euro, as an index */
  const level = (c: string, q: string) => wage(c, q) / (CURRENCY[c] ? cell(fx, CURRENCY[c], q) : 1);
  const country = (code: string): Country => {
    const growth = level(code, quarter) / level(code, `${surveyYear}-Q4`);
    const year = [1, 2, 3, 4].map((q) => level(code, `${taxYear}-Q${q}`)).reduce((a, b) => a + b) / 4;
    // tax brackets follow wages, so the cases move with them
    const taxGrowth = level(code, quarter) / year / 12;
    const at = (m: string) => cell(pay, `${code}_${m}`, surveyYear) * growth;
    return {
      code,
      points: [{ share: 0.1, value: at("D1") }, { share: 0.5, value: at("MED") }, { share: 0.9, value: at("D9") }],
      average: at("MEAN"),
      worth: cell(prices, "BG", priceYear) / cell(prices, code, priceYear),
      tax: [50, 67, 80, 100, 125, 167].map((n) => ({ gross: cell(tax, `${code}_GRS_${n}`, taxYear) * taxGrowth, net: cell(tax, `${code}_NET_${n}`, taxYear) * taxGrowth })),
    };
  };
  return { countries: codes.map(country), quarter, surveyYear, taxYear, priceYear, behind, home: country("BG") };
}

/** Average full-time pay in each EU country, highest first, all worked out the same way. */
export function wagesEurope() {
  const e = europeData();
  const rows = [...e.countries, e.home].map((c) => ({ code: c.code, gross: c.average, net: netIn(c, c.average), buys: netIn(c, c.average) * c.worth })).sort((a, b) => b.gross - a.gross);
  return { rows, quarter: e.quarter, taxYear: e.taxYear, priceYear: e.priceYear, surveyYear: e.surveyYear };
}

export type TaxData = { points: Points; typical: number; cap: number; budgetYear: string; /** largest first; shares add up to 1 */ budget: { name: string; share: number }[]; europe: { countries: Country[]; abroad: TaxAbroad } };

/** Budget functions, as shown on the public finances page. */
export const BUDGET = Array.from({ length: 10 }, (_, i) => `fin-spend-gf${String(i + 1).padStart(2, "0")}`);

export function taxData(lang: Locale): TaxData {
  const { points, typical } = payData(lang);
  const parts = BUDGET.map((id) => ({ name: getSeries(id)?.title[lang] ?? id, last: obs(id).at(-1)! }));
  const sum = parts.reduce((a, p) => a + p.last.value, 0);
  return {
    points,
    typical,
    cap: PAYROLL.cap,
    budgetYear: parts[0].last.period,
    europe: { countries: europeData().countries, abroad: taxAbroad() },
    budget: parts.map((p) => ({ name: p.name, share: p.last.value / sum })).sort((a, b) => b.share - a.share),
  };
}

/** Prices by group of spending, relative to the latest month, and how much the average household spends on each. */
export function inflationData(): { months: string[]; groups: Group[]; europe: ReturnType<typeof pricesAbroad> } {
  const prices = table("price-groups"), weights = table("price-weights");
  const year = weights.periods.at(-1)!, months = prices.periods, last = months.at(-1)!;
  // the official weights are in prices of the December before; bring them to what the same things cost now
  const december = `${Number(year) - 1}-12`;
  const spend = (c: string) => (cell(weights, c, year) * cell(prices, c, last)) / cell(prices, c, december);
  const all = GROUPS.flatMap((g) => g.of).reduce((sum, c) => sum + spend(c), 0);
  const groups = GROUPS.map(({ id, name, of }) => {
    const weight = of.reduce((sum, c) => sum + spend(c), 0);
    const rel = months.map((m) => of.reduce((sum, c) => sum + (spend(c) * cell(prices, c, m)) / cell(prices, c, last), 0) / weight);
    return { id, name, weight: weight / all, prices: rel.map((v) => Math.round(v * 1e5) / 1e5) };
  });
  return { months, groups, europe: pricesAbroad() };
}

export function savingsData() {
  const pairs = (id: string) => obs(id).map((x) => [x.period, x.value] as [string, number]);
  return { cpi: pairs("hicp-total").filter(([p]) => p >= "2007-01"), account: pairs("sav-overnight-rate"), deposit: pairs("sav-term-rate"), europe: savingsAbroad() };
}

export function homeData() {
  return { rate: obs("mortgage-rate").at(-1)!.value, limits: limitsIn(BUILD_MONTH), income: typicalCouple(), europe: loansAbroad() };
}

export function retireData() {
  const t = table("life-table-sex"), lifeYear = t.periods.at(-1)!;
  const left: Record<Sex, Record<number, number>> = { F: {}, M: {} };
  for (const r of t.rows) if (r.values[lifeYear] !== undefined) left[r.code[0] as Sex][Number(r.code.slice(1))] = r.values[lifeYear];
  return { today: BUILD_MONTH, left, lifeYear, europe: pensionAbroad() };
}

export type DistrictData = {
  districts: { code: string; name: string }[];
  metrics: { id: string; name: string; detail: string; format: "eur" | "change" | "number"; values: Record<string, number> }[];
  /** whole countries on the same measures, where there is one */
  europe: CountryFacts[];
};

export function districtData(lang: Locale): DistrictData {
  const bg = lang === "bg";
  const codes = Object.keys(DISTRICTS);
  // each one is asked for several times
  const read = new Map<string, ReturnType<typeof obs>>();
  const series = (prefix: string, c: string) => {
    const id = `${prefix}-${c.toLowerCase()}`;
    if (!read.has(id)) read.set(id, obs(id));
    return read.get(id)!;
  };
  const each = (f: (c: string) => number) => Object.fromEntries(codes.map((c) => [c, f(c)]));
  const wages = table("wage-district"), incomes = table("income-district");
  const months = wages.periods.slice(-3), incomeYear = incomes.periods.at(-1)!;
  const back = (p: string, years: number) => `${Number(p.slice(0, 4)) - years}${p.slice(4)}`;
  const mean = (c: string, ps: string[]) => ps.reduce((a, p) => a + cell(wages, c, p), 0) / ps.length;
  const people = (c: string) => series("pop-district", c).at(-1)!;
  const popYear = people(codes[0]).period, popFrom = back(popYear, 10);
  const gdpYear = series("reg-gdp", codes[0]).at(-1)!.period, nightsYear = series("tour-district", codes[0]).at(-1)!.period;
  const permits = series("nsi-permits-district", codes[0]).slice(-4);
  const last = formatPeriod(months.at(-1)!, lang);
  return {
    europe: factsAbroad({ gdp: gdpYear, people: popYear, nights: nightsYear, income: incomeYear }, europeData().countries),
    districts: codes.map((code) => ({ code, name: DISTRICTS[code][lang] })).sort((a, b) => a.name.localeCompare(b.name, lang)),
    metrics: [
      { id: "wage", name: bg ? "заплати" : "pay", detail: bg ? `средна брутна, три месеца до ${last}` : `average gross, three months to ${last}`, format: "eur", values: each((c) => mean(c, months)) },
      { id: "wage-growth", name: bg ? "ръст на заплатите" : "pay growth", detail: bg ? "за пет години, без да вадим инфлацията" : "over five years, before inflation", format: "change", values: each((c) => (mean(c, months) / mean(c, months.map((p) => back(p, 5))) - 1) * 100) },
      { id: "income", name: bg ? "доходи" : "incomes", detail: bg ? `човекът по средата, за година, ${incomeYear}` : `the middle person, a year, ${incomeYear}`, format: "eur", values: each((c) => cell(incomes, c, incomeYear)) },
      { id: "gdp", name: bg ? "икономика" : "economy", detail: bg ? `БВП на човек, ${gdpYear}` : `GDP per person, ${gdpYear}`, format: "eur", values: each((c) => series("reg-gdp", c).at(-1)!.value) },
      {
        id: "people",
        name: bg ? "ръст на населението" : "population growth",
        detail: bg ? `от ${popFrom} до ${popYear}` : `from ${popFrom} to ${popYear}`,
        format: "change",
        values: each((c) => (people(c).value / series("pop-district", c).find((o) => o.period === popFrom)!.value - 1) * 100),
      },
      { id: "building", name: bg ? "нови жилища" : "new homes", detail: bg ? `разрешени на 1000 души, година до ${formatPeriod(permits[3].period, lang)}` : `permitted per 1,000 people, year to ${formatPeriod(permits[3].period, lang)}`, format: "number", values: each((c) => (series("nsi-permits-district", c).slice(-4).reduce((a, o) => a + o.value, 0) / people(c).value) * 1000) },
      { id: "nights", name: bg ? "туризъм" : "tourism", detail: bg ? `нощувки на един жител, ${nightsYear}` : `nights per resident, ${nightsYear}`, format: "number", values: each((c) => series("tour-district", c).at(-1)!.value / people(c).value) },
    ],
  };
}

/** Monthly consumer prices, for the raise calculator. */
export function raiseData() {
  const o = obs("hicp-total");
  const wage = obs("wage-month");
  return { pay: payData("bg").typical, cpi: o.map((x) => [x.period, x.value] as [string, number]), wage: wage.map((x) => [x.period, x.value] as [string, number]), europe: raiseAbroad() };
}

/** Yearly net income per equivalent adult: published cut-offs, in order. */
export function householdData(): { points: Points; survey: string; income: number; europe: ReturnType<typeof incomeAbroad> } {
  const t = table("income-cutoffs");
  const year = t.periods.at(-1)!;
  const share = (code: string) => (/^P\d+$/.test(code) ? Number(code.slice(1)) / 100 : /^D\d$/.test(code) ? Number(code.slice(1)) / 10 : code === "Q1" ? 0.25 : code === "Q3" ? 0.75 : null);
  const points = t.rows
    .flatMap((r) => {
      const s = share(r.code), v = r.values[year];
      return s !== null && v !== undefined ? [{ share: s, value: v }] : [];
    })
    .sort((a, b) => a.share - b.share);
  return { points, survey: year, income: typicalCouple(), europe: incomeAbroad(year) };
}

export function generationData() {
  const ages = table("age-structure"), life = table("life-table");
  const year = ages.periods.at(-1)!, lifeYear = life.periods.at(-1)!;
  return {
    year: Number(year),
    /** people aged 0, 1, … 99 and 100+ on 1 January */
    people: ages.rows.map((r) => r.values[year]),
    births: Object.fromEntries(obs("pop-births").map((o) => [o.period, o.value])) as Record<string, number>,
    lifeYear,
    left: life.rows.map((r) => r.values[lifeYear]),
    europe: agesAbroad(),
  };
}
