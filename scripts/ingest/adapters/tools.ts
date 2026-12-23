import { fetchIfChanged, forget, FORCE } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { fetchInfostat } from "../../lib/infostat";
import { infostatSource, namedMonth } from "../../lib/nsiFirst";
import { hasTable, writeTable } from "../../lib/store";
import type { Table } from "../../../src/lib/series";
import type { L10n } from "../../../src/lib/i18n";
import { EU } from "../../../src/lib/europe";
import { GROUPS } from "../../../src/lib/basket";
import { parseCsv } from "../../lib/csv";
import { MIR } from "./ecb";

/** Tables behind the calculators: how pay, household income and ages are spread. */
type Part = { dataset: string; filters: Record<string, string | string[]>; row: (key: Record<string, string>) => string | null };
type Def = { /** Eurostat with NSI unless set */ by?: L10n; id: string; title: L10n; unit: L10n; notes?: L10n; parts: Part[]; expect: number };

const same = (s: string): L10n => ({ bg: s, en: s });
const PAY_NOTE = {
  bg: "Наети в икономиката без държавната администрация, фирми от всякакъв размер, октомври.",
  en: "Employees outside public administration, firms of every size, October.",
};

const EUROSTAT: L10n = { bg: "Евростат", en: "Eurostat" };
const GEO = Object.keys(EU);
/** Currencies of the EU countries outside the euro in the quarters we compare. */
const CURRENCIES = ["CZK", "DKK", "HUF", "PLN", "RON", "SEK"];
/** The pay survey is for October 2022: growth is counted from that quarter. */
const SURVEY_QUARTER = "2022-Q4";

/** Pay across the EU, for the "where does my pay put me" tool. */
const EUROPE: Def[] = [
  {
    id: "pay-eu",
    by: EUROSTAT,
    title: { bg: "Заплатите в ЕС, пълен работен ден", en: "Full-time pay in the EU" },
    unit: { bg: "€ на месец, бруто", en: "€ a month, gross" },
    notes: PAY_NOTE,
    parts: [{ dataset: "earn_ses_monthly", filters: { geo: GEO, lastTimePeriod: "1", nace_r2: "B-S_X_O", isco08: "TOTAL", age: "TOTAL", sex: "T", worktime: "FT", indic_se: ["D1_E_EUR", "MED_E_EUR", "D9_E_EUR", "MEAN_E_EUR"] }, row: (k) => `${k.geo}_${k.indic_se.split("_")[0]}` }],
    expect: GEO.length * 4,
  },
  {
    id: "pay-eu-growth",
    by: EUROSTAT,
    title: { bg: "Заплати за час в ЕС", en: "Hourly wages in the EU" },
    unit: { bg: "индекс в национална валута, 2020 = 100", en: "index in national currency, 2020 = 100" },
    parts: [{ dataset: "lc_lci_r2_q", filters: { geo: GEO, sinceTimePeriod: "2005-Q1", nace_r2: "B-S", lcstruct: "D11", s_adj: "SCA", unit: "I20" }, row: (k) => k.geo }],
    expect: GEO.length,
  },
  {
    id: "pay-eu-tax",
    by: EUROSTAT,
    title: { bg: "Бруто и нето в ЕС при различна заплата", en: "Gross and net pay in the EU at different pay" },
    unit: { bg: "€ на година, човек без деца", en: "€ a year, single without children" },
    parts: [{ dataset: "earn_nt_net", filters: { geo: GEO, lastTimePeriod: "1", currency: "EUR", estruct: ["GRS", "NET"], ecase: [50, 67, 80, 100, 125, 167].map((n) => `P1_NCH_AW${n}`) }, row: (k) => `${k.geo}_${k.estruct}_${k.ecase.replace("P1_NCH_AW", "")}` }],
    expect: GEO.length * 12,
  },
  {
    id: "price-levels",
    by: EUROSTAT,
    title: { bg: "Равнище на цените за домакинствата в ЕС", en: "Price levels for households in the EU" },
    unit: { bg: "ЕС = 100", en: "EU = 100" },
    parts: [{ dataset: "prc_ppp_ind_1", filters: { geo: GEO, lastTimePeriod: "1", indic_ppp: "PLI_EU27_2020", ppp_cat18: "E011" }, row: (k) => k.geo }],
    expect: GEO.length,
  },
  {
    id: "fx-quarter",
    by: EUROSTAT,
    title: { bg: "Валутни курсове", en: "Exchange rates" },
    unit: { bg: "национална валута за 1 €", en: "national currency per €1" },
    parts: [{ dataset: "ert_bil_eur_q", filters: { sinceTimePeriod: SURVEY_QUARTER, statinfo: "AVG", currency: CURRENCIES }, row: (k) => k.currency }],
    expect: CURRENCIES.length,
  },
  {
    id: "income-eu",
    by: EUROSTAT,
    title: { bg: "Граници на доходите на домакинствата в ЕС", en: "Household income cut-off points in the EU" },
    unit: { bg: "€ годишно на еквивалентен член, нето", en: "€ a year per equivalent adult, net" },
    parts: [{ dataset: "ilc_di01", filters: { geo: GEO, lastTimePeriod: "3", statinfo: "TC", unit: "EUR", quant_inc: [..."123456789"].map((n) => `D${n}`).concat("P1", "P2", "P5", "P95", "P98", "P99") }, row: (k) => `${k.geo}_${k.quant_inc}` }],
    expect: GEO.length * 13,
  },
  {
    // from 2005, like the raise tool; EA is the euro area as it was in each month
    id: "prices-eu",
    by: EUROSTAT,
    title: { bg: "Потребителски цени в ЕС", en: "Consumer prices in the EU" },
    unit: { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" },
    parts: [{ dataset: "prc_hicp_minr", filters: { geo: [...GEO, "EA"], sinceTimePeriod: "2005-01", unit: "I25", coicop18: "TOTAL" }, row: (k) => k.geo }],
    expect: GEO.length + 1,
  },
  {
    id: "tax-eu",
    by: EUROSTAT,
    title: { bg: "Данъци и осигуровки в ЕС", en: "Taxes and contributions in the EU" },
    unit: { bg: "WEDGE: % от разхода за труд при заплата 2/3 от средната; ALL: % от БВП", en: "WEDGE: % of labour cost at two thirds of average pay; ALL: % of GDP" },
    parts: [
      { dataset: "earn_nt_taxwedge", filters: { geo: GEO, lastTimePeriod: "3" }, row: (k) => `${k.geo}_WEDGE` },
      { dataset: "gov_10a_taxag", filters: { geo: GEO, lastTimePeriod: "3", unit: "PC_GDP", sector: "S13_S212", na_item: "D2_D5_D91_D61_M_D995" }, row: (k) => `${k.geo}_ALL` },
    ],
    expect: GEO.length * 2,
  },
  {
    id: "pension-age-eu",
    by: EUROSTAT,
    title: { bg: "На колко години хората са започнали да получават пенсия", en: "Age at which people started receiving a pension" },
    unit: { bg: "години, средно, хора на 50–74", en: "years, average, people aged 50–74" },
    parts: [{ dataset: "lfso_23pens03", filters: { geo: GEO, statinfo: "AVG", age: "Y50-74", sex: ["M", "F"] }, row: (k) => `${k.geo}_${k.sex}` }],
    expect: GEO.length * 2,
  },
  {
    id: "life-eu",
    by: EUROSTAT,
    title: { bg: "Оставащи години живот в ЕС", en: "Years of life left in the EU" },
    unit: { bg: "години", en: "years" },
    parts: [{ dataset: "demo_mlexpec", filters: { geo: GEO, lastTimePeriod: "3", sex: ["M", "F"], age: Array.from({ length: 26 }, (_, i) => `Y${55 + i}`) }, row: (k) => `${k.geo}_${k.sex}${k.age.slice(1)}` }],
    expect: GEO.length * 52,
  },
  {
    id: "ages-eu",
    by: EUROSTAT,
    title: { bg: "Население по възраст в ЕС", en: "Population by age in the EU" },
    unit: { bg: "души на 1 януари", en: "people on 1 January" },
    parts: [{ dataset: "demo_pjan", filters: { geo: GEO, lastTimePeriod: "1", sex: "T" }, row: (k) => (ageCode(k.age) ? `${k.geo}_${ageCode(k.age)}` : null) }],
    expect: GEO.length * 100,
  },
  {
    id: "country-facts",
    by: EUROSTAT,
    title: { bg: "Държавите в ЕС: икономика, население, туризъм", en: "EU countries: economy, population, tourism" },
    unit: { bg: "GDP: € на човек; POP: души на 1 януари; NIGHTS: нощувки", en: "GDP: € per person; POP: people on 1 January; NIGHTS: nights" },
    parts: [
      { dataset: "nama_10_pc", filters: { geo: GEO, lastTimePeriod: "4", unit: "CP_EUR_HAB", na_item: "B1GQ" }, row: (k) => `${k.geo}_GDP` },
      { dataset: "demo_pjan", filters: { geo: GEO, lastTimePeriod: "13", sex: "T", age: "TOTAL" }, row: (k) => `${k.geo}_POP` },
      { dataset: "tour_occ_ninat", filters: { geo: GEO, lastTimePeriod: "4", c_resid: "TOTAL", unit: "NR", nace_r2: "I551-I553" }, row: (k) => `${k.geo}_NIGHTS` },
    ],
    expect: GEO.length * 3,
  },
];

const DEFS: Def[] = [
  ...EUROPE,
  {
    id: "min-wage-eu",
    by: EUROSTAT,
    title: { bg: "Минимална заплата в ЕС", en: "Minimum wage in the EU" },
    unit: { bg: "€ на месец, бруто", en: "€ a month, gross" },
    // five members have no legal minimum: Austria, Denmark, Finland, Italy, Sweden
    parts: [{ dataset: "earn_mw_cur", filters: { geo: GEO, lastTimePeriod: "2", currency: "EUR" }, row: (k) => k.geo }],
    expect: 22,
  },
  {
    // P10, median and P90 in euro, plus the low-pay line (two thirds of the median) with the share below it
    id: "pay-spread",
    title: { bg: "Как са разпределени заплатите", en: "How pay is spread" },
    unit: { bg: "€ на месец, бруто", en: "€ a month, gross" },
    notes: PAY_NOTE,
    parts: [
      ...["18", "22"].map((y): Part => ({
        dataset: `earn_ses${y}_mdeci`,
        filters: { geo: "BG", worktime: "TOTAL", unit: ["EUR", "PC"] },
        row: (k) => (k.unit === "EUR" ? (k.quant_inc ?? k.quantile) : (k.quant_inc ?? k.quantile) === "S2" ? "S2_SHARE" : null),
      })),
      { dataset: "earn_ses22_23", filters: { geo: "BG", sizeclas: "TOTAL", nace_r2: "B-S_X_O", unit: "EUR", indic_se: "ERN", sex: "T" }, row: (k) => (k.isced11 === "TOTAL" ? "MEAN" : `MEAN_${k.isced11}`) },
      { dataset: "earn_ses22_23", filters: { geo: "BG", sizeclas: "TOTAL", nace_r2: "B-S_X_O", unit: "EUR", indic_se: "ERN", isced11: "TOTAL", sex: ["M", "F"] }, row: (k) => `MEAN_${k.sex}` },
    ],
    expect: 11,
  },
  {
    id: "min-wage",
    title: { bg: "Минимална заплата", en: "Minimum wage" },
    unit: { bg: "€ на месец, бруто", en: "€ a month, gross" },
    parts: [{ dataset: "earn_mw_cur", filters: { geo: "BG", currency: "EUR" }, row: () => "BG" }],
    expect: 1,
  },
  {
    id: "income-cutoffs",
    title: { bg: "Граници на доходите на домакинствата", en: "Household income cut-off points" },
    unit: { bg: "€ годишно на еквивалентен член, нето", en: "€ a year per equivalent adult, net" },
    parts: [{ dataset: "ilc_di01", filters: { geo: "BG", statinfo: "TC", unit: "EUR" }, row: (k) => k.quant_inc }],
    expect: 20,
  },
  {
    id: "age-structure",
    title: { bg: "Население по възраст", en: "Population by age" },
    unit: { bg: "души на 1 януари", en: "people on 1 January" },
    parts: [{ dataset: "demo_pjan", filters: { geo: "BG", sex: "T" }, row: (k) => ageCode(k.age) }],
    expect: 101,
  },
  {
    id: "life-table",
    title: { bg: "Оставащи години живот по възраст", en: "Years of life left, by age" },
    unit: { bg: "години", en: "years" },
    parts: [{ dataset: "demo_mlexpec", filters: { geo: "BG", sex: "T" }, row: (k) => ageCode(k.age) }],
    expect: 80,
  },
  {
    id: "life-table-sex",
    title: { bg: "Оставащи години живот по възраст и пол", en: "Years of life left, by age and sex" },
    unit: { bg: "години", en: "years" },
    parts: [{ dataset: "demo_mlexpec", filters: { geo: "BG", sex: ["M", "F"] }, row: (k) => (/^Y(6\d|7\d|80)$/.test(k.age) ? `${k.sex}${k.age.slice(1)}` : null) }],
    expect: 42,
  },
];

/** Y_LT1 → 000, Y37 → 037, Y_OPEN → 100; totals and bands → null */
export function ageCode(age: string): string | null {
  if (age === "Y_LT1") return "000";
  if (age === "Y_OPEN") return "100";
  const m = /^Y(\d{1,2})$/.exec(age);
  return m ? m[1].padStart(3, "0") : null;
}

/** Only recent years are used by the tools; older ones would only bloat the file. */
const KEEP: Record<string, number> = { "age-structure": 1, "life-table": 1, "life-table-sex": 1, "income-cutoffs": 2 };

async function build(d: Def): Promise<string[]> {
  const urls = d.parts.map((p) => eurostatUrl(p.dataset, p.filters));
  try {
    const bufs = await Promise.all(urls.map((u) => fetchIfChanged(u, {}, FORCE || !hasTable(d.id))));
    if (bufs.every((b) => !b)) return [];
    // one part changed: read the others again, a table is always written whole
    const all = await Promise.all(bufs.map((b, i) => b ?? fetchIfChanged(urls[i], {}, true)));
    const rows = new Map<string, Record<string, number>>();
    all.forEach((buf, i) => {
      for (const { key, obs } of decode(JSON.parse(buf!.toString("utf8")) as JsonStat)) {
        const code = d.parts[i].row(key);
        if (!code) continue;
        const values = rows.get(code) ?? {};
        for (const o of obs) values[o.period] = o.value;
        rows.set(code, values);
      }
    });
    if (rows.size < d.expect) throw new Error(`only ${rows.size} rows, expected ${d.expect}`);
    let periods = [...new Set([...rows.values()].flatMap((v) => Object.keys(v)))].sort();
    if (KEEP[d.id]) periods = periods.slice(-KEEP[d.id]);
    const table: Table = {
      id: d.id,
      title: d.title,
      unit: d.unit,
      ...(d.notes ? { notes: d.notes } : {}),
      source: { name: d.by ?? { bg: "Евростат / НСИ", en: "Eurostat / NSI" }, url: `https://ec.europa.eu/eurostat/databrowser/view/${d.parts[0].dataset}/default/table`, dataset: [...new Set(d.parts.map((p) => p.dataset))].join(", ") },
      fetchedAt: new Date().toISOString(),
      periods,
      rows: [...rows].map(([code, v]) => ({ code, name: same(code), values: Object.fromEntries(periods.filter((p) => v[p] !== undefined).map((p) => [p, v[p]])) })),
    };
    return writeTable(table) ? [`table:${d.id}`] : [];
  } catch (e) {
    urls.forEach(forget);
    throw new Error(`${d.id}: ${(e as Error).message}`);
  }
}

/**
 * Consumer prices by group of spending, for the "my inflation" tool: together the
 * groups cover the whole basket, without overlaps. Code at Eurostat → name at NSI.
 */
const BASKET: Record<string, string> = {
  CP01: "Food and non-alcoholic beverages",
  CP02: "Alcoholic beverages, tobacco and narcotics",
  CP03: "Clothing and footwear",
  CP041: "Actual rental payments made for housing",
  CP043: "Maintenance, repair and security of the dwelling",
  CP044: "Water supply and miscellaneous services relating to the dwelling",
  CP045: "Electricity, gas and other fuels",
  CP05: "Furnishings, household equipment and routine household maintenance",
  CP06: "Health",
  CP071: "Purchase of vehicles",
  CP0721: "Parts and accessories for personal transport equipment",
  CP0722: "Fuels and lubricants for personal transport equipment",
  CP0723: "Maintenance and repair of personal transport equipment",
  CP0724: "Other services related to personal transport equipment",
  CP073: "Passenger transport services",
  CP074: "Transport services for goods",
  CP08: "Information and communication",
  CP09: "Recreation, sport and culture",
  CP10: "Education services",
  CP11: "Restaurants and accommodation services",
  CP12: "Insurance and financial services",
  CP13: "Personal care, social protection and miscellaneous goods and services",
};
const BASKET_MONTHS = 61;
const INFOSTAT_HICP = 2791;
type Rows = Map<string, Record<string, number>>;

async function eurostatRows(dataset: string, filters: Record<string, string>): Promise<Rows> {
  const buf = await fetchIfChanged(eurostatUrl(dataset, { geo: "BG", coicop18: Object.keys(BASKET), ...filters }), {}, true);
  return new Map(decode(JSON.parse(buf!.toString("utf8")) as JsonStat).map(({ key, obs }) => [key.coicop18, Object.fromEntries(obs.map((o) => [o.period, o.value]))]));
}
async function nsiRows(): Promise<Rows> {
  const names = Object.values(BASKET);
  const got = await fetchInfostat(INFOSTAT_HICP, { Indicators: /^HICP, 2025 = 100$/, COICOP_HICP_2026: new RegExp(`^(${names.join("|")})$`) });
  const rows: Rows = new Map(Object.keys(BASKET).map((c) => [c, {}]));
  const code = new Map(Object.entries(BASKET).map(([c, n]) => [n, c]));
  for (const r of got) rows.get(code.get(r.dims.COICOP_HICP_2026)!)![namedMonth(r.dims)] = r.value;
  return rows;
}
/** The latest months, each complete; throws if a group is missing or has a gap. */
export function lastMonths(rows: Rows, n: number): string[] {
  const periods = [...new Set([...rows.values()].flatMap((v) => Object.keys(v)))].sort().slice(-n);
  for (const c of Object.keys(BASKET)) for (const p of periods) if (!((rows.get(c)?.[p] ?? 0) > 0)) throw new Error(`no ${c} for ${p}`);
  if (periods.length < n) throw new Error(`only ${periods.length} months`);
  return periods;
}
const toTable = (rows: Rows, periods: string[]) => [...rows].map(([code, v]) => ({ code, name: same(BASKET[code]), values: Object.fromEntries(periods.map((p) => [p, v[p]])) }));

async function buildBasket(): Promise<string[]> {
  const eurostat = (dataset: string) => ({ name: { bg: "Евростат / НСИ", en: "Eurostat / NSI" }, url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`, dataset });
  const now = new Date().toISOString();
  const changed: string[] = [];

  const weights = await eurostatRows("prc_hicp_iw", { lastTimePeriod: "1" });
  const year = Object.keys(weights.get("CP01") ?? {})[0];
  const sum = [...weights.values()].reduce((a, v) => a + (v[year] ?? NaN), 0);
  if (weights.size !== Object.keys(BASKET).length || !(Math.abs(sum - 1000) < 1)) throw new Error(`price-weights: ${weights.size} groups add up to ${sum}, not 1000`);
  if (writeTable({ id: "price-weights", title: { bg: "Тегла в потребителската кошница", en: "Weights in the consumer basket" }, unit: { bg: "на хиляда", en: "per thousand" }, source: eurostat("prc_hicp_iw"), fetchedAt: now, periods: [year], rows: toTable(weights, [year]) })) changed.push("table:price-weights");

  // NSI first, Eurostat if NSI cannot be read or is behind
  const backup = await eurostatRows("prc_hicp_minr", { unit: "I25" });
  const theirs = lastMonths(backup, BASKET_MONTHS);
  let rows = backup, periods = theirs, source: Table["source"] = eurostat("prc_hicp_minr");
  try {
    const nsi = await nsiRows();
    const months = lastMonths(nsi, BASKET_MONTHS);
    if (months.at(-1)! < theirs.at(-1)!) throw new Error(`NSI stops at ${months.at(-1)}`);
    [rows, periods, source] = [nsi, months, infostatSource([INFOSTAT_HICP])];
  } catch (e) {
    console.warn(`  price-groups: using Eurostat (${(e as Error).message})`);
  }
  if (writeTable({ id: "price-groups", title: { bg: "Потребителски цени по групи разходи", en: "Consumer prices by group of spending" }, unit: { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" }, source, fetchedAt: now, periods, rows: toTable(rows, periods) })) changed.push("table:price-groups");
  return changed;
}

const spans = [12, 36, 60];
const monthsBack = (p: string, n: number) => {
  const m = Number(p.slice(0, 4)) * 12 + Number(p.slice(5)) - 1 - n;
  return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
};

/**
 * The tool's groups of spending in every EU country: what €1 of each today cost 1, 3 and 5 years earlier,
 * worked out like src/lib/tools.ts does for Bulgaria.
 */
async function buildBasketEurope(): Promise<string[]> {
  const coicop18 = Object.keys(BASKET);
  const read = async (dataset: string, filters: Record<string, string>) => {
    const buf = await fetchIfChanged(eurostatUrl(dataset, { geo: GEO, coicop18, ...filters }), {}, true);
    return new Map(decode(JSON.parse(buf!.toString("utf8")) as JsonStat).map(({ key, obs }) => [`${key.geo}_${key.coicop18}`, new Map(obs.map((o) => [o.period, o.value]))]));
  };
  const [prices, weights] = await Promise.all([read("prc_hicp_minr", { unit: "I25", lastTimePeriod: String(BASKET_MONTHS + 1) }), read("prc_hicp_iw", { lastTimePeriod: "2" })]);
  const months = [...prices.get("BG_CP01")!.keys()].sort();
  // the newest month every country has published
  const last = months.findLast((m) => GEO.every((g) => prices.get(`${g}_CP01`)?.has(m)));
  if (!last || last < months.at(-2)!) throw new Error("price-groups-eu: a country is more than a month behind");
  const starts = spans.map((n) => monthsBack(last, n)), december = `${Number(last.slice(0, 4)) - 1}-12`;
  const rows = GEO.flatMap((geo) =>
    GROUPS.map(({ id, of }) => {
      let now = 0;
      const then = starts.map(() => 0);
      for (const c of of) {
        const p = prices.get(`${geo}_${c}`), w = weights.get(`${geo}_${c}`)?.get(last.slice(0, 4));
        // a part a country does not publish for the whole time is left out of its group
        if (!p || w === undefined || ![last, december, ...starts].every((m) => p.has(m))) continue;
        const spend = (w * p.get(last)!) / p.get(december)!;
        now += spend;
        starts.forEach((m, i) => (then[i] += (spend * p.get(m)!) / p.get(last)!));
      }
      if (!(now > 0)) throw new Error(`price-groups-eu: no ${id} for ${geo}`);
      return { code: `${geo}_${id}`, name: same(`${geo}_${id}`), values: Object.fromEntries([...starts.map((m, i) => [m, Math.round((then[i] / now) * 1e5) / 1e5]), [last, 1]]) };
    }),
  );
  const table: Table = {
    id: "price-groups-eu",
    title: { bg: "Потребителски цени по групи разходи в ЕС", en: "Consumer prices by group of spending in the EU" },
    unit: { bg: "спрямо последния месец", en: "relative to the latest month" },
    source: { name: EUROSTAT, url: "https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table", dataset: "prc_hicp_minr, prc_hicp_iw" },
    fetchedAt: new Date().toISOString(),
    periods: [...starts, last],
    rows,
  };
  return writeTable(table) ? ["table:price-groups-eu"] : [];
}

/** Interest on household accounts, new deposits and new home loans in the euro area, from the ECB. */
async function buildBankRates(): Promise<string[]> {
  const url = `${MIR}M..B.L21+L22+A2C.A.R.A.2250.EUR.N?format=csvdata&detail=dataonly&startPeriod=2007-01`;
  const buf = await fetchIfChanged(url, {}, FORCE || !hasTable("bank-rates-eu"));
  if (!buf) return [];
  try {
    const [head, ...lines] = parseCsv(buf.toString("utf8"));
    const at = (name: string) => {
      const i = head.indexOf(name);
      if (i < 0) throw new Error(`no column ${name}`);
      return i;
    };
    const [geo, item, period, value] = ["REF_AREA", "BS_ITEM", "TIME_PERIOD", "OBS_VALUE"].map(at);
    const rows = new Map<string, Record<string, number>>();
    for (const l of lines) {
      const v = Number(l[value]);
      if (!l[value] || !Number.isFinite(v)) continue;
      const code = `${({ GR: "EL", U2: "EA" } as Record<string, string>)[l[geo]] ?? l[geo]}_${({ L21: "ACCOUNT", L22: "DEPOSIT", A2C: "LOAN" } as Record<string, string>)[l[item]]}`;
      rows.set(code, { ...rows.get(code), [l[period]]: v });
    }
    if (rows.size < 22 * 3) throw new Error(`only ${rows.size} rows`);
    const table: Table = {
      id: "bank-rates-eu",
      title: { bg: "Лихви за домакинствата в еврозоната", en: "Interest rates for households in the euro area" },
      unit: { bg: "% годишно", en: "% a year" },
      source: { name: { bg: "Европейска централна банка", en: "European Central Bank" }, url: "https://data.ecb.europa.eu/data/datasets/MIR", dataset: "MIR" },
      fetchedAt: new Date().toISOString(),
      periods: [...new Set([...rows.values()].flatMap((v) => Object.keys(v)))],
      rows: [...rows].map(([code, values]) => ({ code, name: same(code), values })),
    };
    return writeTable(table) ? ["table:bank-rates-eu"] : [];
  } catch (e) {
    forget(url);
    throw new Error(`bank-rates-eu: ${(e as Error).message}`);
  }
}

export async function run(): Promise<string[]> {
  const res = await Promise.allSettled([...DEFS.map(build), buildBasket(), buildBasketEurope(), buildBankRates()]);
  const changed = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const errors = res.flatMap((r) => (r.status === "rejected" ? [(r.reason as Error).message] : []));
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
