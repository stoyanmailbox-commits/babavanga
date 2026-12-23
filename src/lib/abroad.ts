// Build-time figures for the other EU countries, one function per calculator.
import { GROUPS } from "./basket";
import { getTable } from "./data";
import { EU, EU_AVERAGE, EURO_AREA } from "./europe";
import type { Points } from "./pay";
import type { Sex } from "./retire";
import { accountPath, depositPath, type Monthly } from "./savings";
import type { Table } from "./series";

const table = (id: string): Table => {
  const t = getTable(id);
  if (!t) throw new Error(`missing table ${id}: run npm run ingest`);
  return t;
};
/** code → its values, looked up once per table */
const rowsOf = (t: Table) => {
  const m = new Map(t.rows.map((r) => [r.code, r.values]));
  return (code: string) => {
    const v = m.get(code);
    if (!v) throw new Error(`${t.id}: no ${code}`);
    return v;
  };
};
/** the newest value, no later than `until` */
const latest = (v: Record<string, number>, until = "9999") => {
  const period = Object.keys(v).filter((p) => p <= until).sort().at(-1);
  if (!period) throw new Error(`no value up to ${until}`);
  return { period, value: v[period] };
};
const round = (v: number, digits: number) => Number(v.toFixed(digits));

/** Everyone but Bulgaria, which has better data of its own; the EU as a whole first. */
export const ABROAD = Object.keys(EU).filter((c) => c !== "BG");
/** The euro area without Bulgaria, and its average */
const EURO = [EURO_AREA, ...ABROAD.filter((c) => c !== EU_AVERAGE && !["CZ", "DK", "HU", "PL", "RO", "SE"].includes(c))];

/** What €1 in a country is worth in Bulgarian prices. */
function worth(code: string) {
  const t = table("price-levels"), year = t.periods.at(-1)!, row = rowsOf(t);
  return row("BG")[year] / row(code)[year];
}

export type IncomeAbroad = { code: string; /** a year, per equivalent adult */ points: Points; worth: number };
export function incomeAbroad(year: string): IncomeAbroad[] {
  const t = table("income-eu");
  return ABROAD.map((code) => ({
    code,
    worth: worth(code),
    points: t.rows
      .filter((r) => r.code.startsWith(`${code}_`))
      .map((r) => ({ q: r.code.slice(code.length + 1), v: latest(r.values, year).value }))
      // the lowest two hundredths are people with almost no income on paper, and differ wildly between surveys
      .filter(({ q, v }) => q !== "P1" && q !== "P2" && v > 0)
      .map(({ q, v }) => ({ share: Number(q.slice(1)) / (q[0] === "D" ? 10 : 100), value: Math.round(v) }))
      .sort((a, b) => a.share - b.share),
  }));
}

export type PricesAbroad = { /** newest month */ to: string; countries: { code: string; /** years back → each group's price then, relative to now (order of GROUPS) */ then: Record<number, number[]>; /** years back → % change of the average basket */ average: Record<number, number> }[] };
export function pricesAbroad(): PricesAbroad {
  const t = table("price-groups-eu"), to = t.periods.at(-1)!, row = rowsOf(t), all = rowsOf(table("prices-eu"));
  const back = (y: number) => `${Number(to.slice(0, 4)) - y}${to.slice(4)}`;
  const years = [1, 3, 5];
  return {
    to,
    countries: ABROAD.map((code) => ({
      code,
      then: Object.fromEntries(years.map((y) => [y, GROUPS.map((g) => row(`${code}_${g.id}`)[back(y)])])),
      average: Object.fromEntries(years.map((y) => [y, round((all(code)[to] / all(code)[back(y)] - 1) * 100, 2)])),
    })),
  };
}

export type SavingsAbroad = { code: string; /** start year → growth of prices and of €1 in an account and in deposits */ years: Record<string, { prices: number; account: number | null; deposit: number | null }> }[];
export function savingsAbroad(): SavingsAbroad {
  const prices = rowsOf(table("prices-eu")), rates = rowsOf(table("bank-rates-eu"));
  const grow = (path: typeof accountPath, code: string, from: string, months: string[]) => {
    const r = Object.entries(rates(code)).sort(([a], [b]) => a.localeCompare(b)) as Monthly;
    return r.some(([p]) => p === from) ? round(path(r, from, months).at(-1)!, 4) : null;
  };
  return EURO.map((code) => {
    const p = prices(code), months = Object.keys(p).sort().filter((m) => m >= "2007-01"), last = months.at(-1)!;
    return {
      code,
      years: Object.fromEntries(
        months.filter((m) => m.endsWith("-01") && m < last).map((from) => [
          from.slice(0, 4),
          { prices: round(p[last] / p[from], 4), account: grow(accountPath, `${code}_ACCOUNT`, from, months), deposit: grow(depositPath, `${code}_DEPOSIT`, from, months) },
        ]),
      ),
    };
  });
}

export type RaiseAbroad = { /** first month of `prices` */ from: string; /** first quarter of `wages` */ quarter: string; countries: { code: string; prices: number[]; /** hourly wages; null where not published */ wages: (number | null)[] }[] };
export function raiseAbroad(): RaiseAbroad {
  const p = table("prices-eu"), w = table("pay-eu-growth"), prices = rowsOf(p), wages = rowsOf(w);
  return {
    from: p.periods[0],
    quarter: w.periods[0],
    // Bulgaria too: wages must be compared from the same source
    countries: [...ABROAD, "BG"].map((code) => ({ code, prices: p.periods.map((m) => prices(code)[m]).filter((v) => v !== undefined), wages: w.periods.map((q) => wages(code)[q] ?? null) })),
  };
}

export type TaxAbroad = { year: string; allYear: string; countries: Record<string, { /** % of what a job costs the employer, at two thirds of average pay */ wedge: number; /** all taxes and contributions, % of GDP */ all: number }> };
export function taxAbroad(): TaxAbroad {
  const row = rowsOf(table("tax-eu"));
  const year = latest(row("BG_WEDGE")).period, allYear = latest(row("BG_ALL")).period;
  return { year, allYear, countries: Object.fromEntries([...ABROAD, "BG"].map((c) => [c, { wedge: latest(row(`${c}_WEDGE`), year).value, all: latest(row(`${c}_ALL`), allYear).value }])) };
}

/** Average rate on new home loans, newest month. */
export function loansAbroad(): { code: string; rate: number }[] {
  const row = rowsOf(table("bank-rates-eu"));
  return EURO.map((code) => ({ code, rate: latest(row(`${code}_LOAN`)).value }));
}

/** youngest age in `left` */
export const LEFT_FROM = 55;
export type PensionAbroad = { startYear: string; lifeYear: string; countries: { code: string; /** age at which people started a pension */ start: Record<Sex, number>; /** years of life left at 55, 56 … 80 */ left: Record<Sex, number[]> }[] };
export function pensionAbroad(): PensionAbroad {
  const start = table("pension-age-eu"), life = table("life-eu"), s = rowsOf(start), l = rowsOf(life);
  const lifeYear = latest(l("BG_F65")).period;
  return {
    startYear: start.periods.at(-1)!,
    lifeYear,
    countries: [...ABROAD, "BG"].map((code) => {
      const left = (sex: Sex) => Array.from({ length: 26 }, (_, i) => latest(l(`${code}_${sex}${LEFT_FROM + i}`), lifeYear).value);
      return { code, start: { F: latest(s(`${code}_F`)).value, M: latest(s(`${code}_M`)).value }, left: { F: left("F"), M: left("M") } };
    }),
  };
}

/** People aged 0, 1 … 99 in every country, per 100,000 of the whole population, and how many live there in all. */
export type AgesAbroad = { year: string; countries: { code: string; total: number; per: number[] }[] };
export function agesAbroad(): AgesAbroad {
  const t = table("ages-eu"), year = t.periods.at(-1)!, row = rowsOf(t), facts = rowsOf(table("country-facts"));
  return {
    year,
    countries: ABROAD.map((code) => {
      const total = facts(`${code}_POP`)[year];
      return { code, total, per: Array.from({ length: 100 }, (_, a) => round((row(`${code}_${String(a).padStart(3, "0")}`)[year] / total) * 1e5, 1)) };
    }),
  };
}

export type CountryFacts = { code: string; values: Record<string, number> };
/** The district tool's measures for whole countries. Building is left out: there is no comparable count of homes. */
export function factsAbroad(years: { gdp: string; people: string; nights: string; income: string }, wages: { code: string; average: number }[]): CountryFacts[] {
  const f = rowsOf(table("country-facts")), growth = rowsOf(table("pay-eu-growth")), income = rowsOf(table("income-eu"));
  return ABROAD.map((code) => {
    const people = f(`${code}_POP`), now = latest(people, years.people);
    const before = people[String(Number(now.period) - 10)];
    const w = growth(code), q = latest(w), then = w[`${Number(q.period.slice(0, 4)) - 5}${q.period.slice(4)}`];
    return {
      code,
      values: {
        wage: wages.find((x) => x.code === code)!.average,
        "wage-growth": (q.value / then - 1) * 100,
        income: latest(income(`${code}_D5`), years.income).value,
        gdp: latest(f(`${code}_GDP`), years.gdp).value,
        people: (now.value / before - 1) * 100,
        nights: latest(f(`${code}_NIGHTS`), years.nights).value / latest(people, years.nights).value,
      },
    };
  });
}
