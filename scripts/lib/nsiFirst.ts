import type { Obs } from "../../src/lib/forecast";
import type { L10n } from "../../src/lib/i18n";
import type { Series } from "../../src/lib/series";
import { infostatPeriod, type InfostatRecord, type Keep } from "./infostat";
import { NSI_DISTRICT_TO_NUTS3 } from "./nsiOpendata";

/**
 * Series we take from NSI's Infostat first, with Eurostat as the backup.
 *
 * A series belongs here only if NSI publishes the same measure and is about as
 * quick as Eurostat. docs/data-sources.md lists what stays on Eurostat and why.
 */
export type Rule = {
  /** first NSI period to use; before it Eurostat's history is better (see each use) */
  from?: string;
  /** NSI's base year differs: compare shapes, and scale Eurostat's earlier years to match */
  rebase?: boolean;
  /** the two count slightly differently: use NSI alone, never join them into one line */
  alone?: boolean;
  /** how far apart two values may be and still count as equal: % of the value, or absolute */
  pct?: number;
  abs?: number;
  /** share of shared periods that may differ by more than that (revisions). Default 0.1 */
  misses?: number;
  unit?: L10n;
  notes?: L10n;
};
export type Job = {
  tables: { id: number; keep?: Keep }[];
  rule?: Rule;
  /** series id → its values, given the rows of each table */
  series: Record<string, (...tables: InfostatRecord[][]) => Obs[]>;
};

type Dims = Record<string, string | RegExp>;
const where = (rows: InfostatRecord[], want: Dims) =>
  rows.filter((r) => Object.entries(want).every(([k, v]) => (typeof v === "string" ? r.dims[k] === v : v.test(r.dims[k] ?? ""))));

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const month = (year: string, i: number, label: string) => {
  if (i < 0) throw new Error(`unexpected Infostat month "${label}"`);
  return `${year}-${String(i + 1).padStart(2, "0")}`;
};
/** The other ways Infostat writes time: "2026Q3", "2026"/"November", "2026"/"XI" in a monthly table. */
const quarter = (d: Record<string, string>) => d.periods.replace(/^(\d{4})Q([1-4])$/, "$1-Q$2");
const named = (d: Record<string, string>) => month(d.periods, MONTHS.indexOf(d.periods_name), d.periods_name);
const roman = (d: Record<string, string>) => month(d.periods, ROMAN.indexOf(d.periods1), d.periods1);

type When = (d: Record<string, string>) => string;
const obs = (rows: InfostatRecord[], when: When = infostatPeriod, f = (v: number) => v): Obs[] => rows.map((r) => ({ period: when(r.dims), value: f(r.value) }));
const pick = (want: Dims, when?: When, f?: (v: number) => number) => (rows: InfostatRecord[]) => obs(where(rows, want), when, f);
/** 31 December of one year is 1 January of the next; school year 2025/2026 is 2026 at Eurostat. */
const nextYear: When = (d) => String(Number((d.Edu_schYear ?? d.periods).slice(0, 4)) + 1);

const TOTAL = "Total for the country";
const BASE25: L10n = { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" };

const hicp = (label: string) => pick({ COICOP_HICP_2026: label }, named);
const hpi = (label: string) => pick({ DwlHPI: label });
const industry = (code: string) => pick({ IND_NOM: new RegExp(`^${code} `), Ind_BYPCH_STS: "2021=100" }, roman);

/** Average of the two halves of each year; years with one half are left out. */
function halves(rows: InfostatRecord[], f = 1): Obs[] {
  const by = new Map<string, number[]>();
  for (const r of rows) by.set(r.dims.periods.slice(0, 4), [...(by.get(r.dims.periods.slice(0, 4)) ?? []), r.value * f]);
  return [...by].filter(([, v]) => v.length === 2).map(([period, v]) => ({ period, value: (v[0] + v[1]) / 2 }));
}

/** GDP in constant prices → % on the same quarter a year earlier (NSI's own index is rounded to whole percents). */
export function yearlyGrowth(levels: Obs[]): Obs[] {
  const at = new Map(levels.map((o) => [o.period, o.value]));
  return levels.flatMap((o) => {
    const before = at.get(`${Number(o.period.slice(0, 4)) - 1}${o.period.slice(4)}`);
    return before ? [{ period: o.period, value: Math.round((o.value / before - 1) * 1000) / 10 }] : [];
  });
}

const shareOfGdp = (label: RegExp) => (accounts: InfostatRecord[], gdp: InfostatRecord[]): Obs[] => {
  const g = new Map(gdp.map((r) => [r.dims.periods, r.value]));
  return where(accounts, { GFS_Annual: label }).flatMap((r) => (g.has(r.dims.periods) ? [{ period: r.dims.periods, value: Math.round((r.value / g.get(r.dims.periods)!) * 1000) / 10 }] : []));
};

const DISTRICT_NAMES: Record<string, string> = {
  Vidin: "BG311", Montana: "BG312", Vratsa: "BG313", Pleven: "BG314", Lovech: "BG315", "Veliko Tarnovo": "BG321", Gabrovo: "BG322", Ruse: "BG323", Razgrad: "BG324", Silistra: "BG325",
  Varna: "BG331", Dobrich: "BG332", Shumen: "BG333", Targovishte: "BG334", Burgas: "BG341", Sliven: "BG342", Yambol: "BG343", "Stara Zagora": "BG344",
  "Sofia-grad": "BG411", Sofia: "BG412", Blagoevgrad: "BG413", Pernik: "BG414", Kyustendil: "BG415", Plovdiv: "BG421", Haskovo: "BG422", Pazardzhik: "BG423", Smolyan: "BG424", Kardzhali: "BG425",
};

const CAUSES: Record<string, RegExp> = { total: /^Total$/, circulatory: /^IX\. /, cancer: /^II\. /, respiratory: /^X\. /, digestive: /^XI\. /, external: /^XX\. /, covid: /COVID-19/ };
const AGES: Record<string, RegExp> = {
  "": /^Total$/,
  "-0-14": /^(0|1-4|5-9|10-14)$/,
  "-15-29": /^(15-19|20-24|25-29)$/,
  "-30-44": /^(30-34|35-39|40-44)$/,
  "-45-64": /^(45-49|50-54|55-59|60-64)$/,
  "-65-74": /^(65-69|70-74)$/,
  "-75-84": /^(75-79|80-84)$/,
  "-85": /^(85-89|90-94|95-99|100\+)$/,
};
/** Deaths of one cause and age band. Infostat leaves cells with no deaths blank, so a covered year without rows is a zero. */
export const deaths = (cause: string, age: string) => (...tables: InfostatRecord[][]): Obs[] => {
  const by = new Map<string, number>();
  for (const r of tables.flat()) {
    const label = r.dims.COD_ICD10ch ?? r.dims.COD_ICD10ch_2021;
    const y = r.dims.periods;
    // COVID-19 has its own line only from 2020
    if (!by.has(y) && (cause !== "covid" || y >= "2020")) by.set(y, 0);
    if (CAUSES[cause].test(label) && AGES[age].test(r.dims.Ages_COD)) by.set(y, (by.get(y) ?? 0) + r.value);
  }
  return [...by].map(([period, value]) => ({ period, value }));
};
const DEATH_KEEP: Keep = { GenderID: /^Total$/, NUTS: /^Total for the country$/ };
const CANCER_NOTE: L10n = {
  bg: "По класификацията на НСИ: всички новообразувания (C00–D48). Почти всички са злокачествени.",
  en: "As classified by NSI: all neoplasms (C00–D48). Nearly all are malignant.",
};
const deathJob = (causes: string[], rule: Rule): Job => ({
  tables: [1568, 1569, 1829].map((id) => ({ id, keep: DEATH_KEEP })),
  // NSI counts every resident who died, Eurostat's table only those who died in the country, so small groups can differ
  rule: { alone: true, pct: 10, abs: 40, misses: 0.2, ...rule },
  series: Object.fromEntries(causes.flatMap((c) => Object.keys(AGES).map((a) => [`health-d-${c}${a}`, deaths(c, a)]))),
});

/** The 2021 census showed fewer people than thought. NSI did not revise the years before it in these tables; Eurostat did. */
const AFTER_CENSUS = "2023";

export const JOBS: Job[] = [
  {
    tables: [{ id: 2791, keep: { Indicators: /^HICP, 2025 = 100$/, COICOP_HICP_2026: /^(Total HICP|Food and non-alcoholic beverages|Electricity, gas and other fuels|Actual rental payments made for housing)$/ } }],
    series: {
      "hicp-total": hicp("Total HICP"),
      "hicp-food": hicp("Food and non-alcoholic beverages"),
      "hicp-utilities": hicp("Electricity, gas and other fuels"),
      "rent-index": hicp("Actual rental payments made for housing"),
    },
  },
  {
    tables: [{ id: 860, keep: { Indicators: /2025 = 100$/ } }],
    rule: { rebase: true, unit: BASE25 },
    series: { "hpi-total": hpi("Total HPI"), "hpi-new": hpi("New dwellings"), "hpi-existing": hpi("Existing dwellings") },
  },
  { tables: [{ id: 2310 }], series: { "construction-cost": pick({ CMRs: "Construction cost index" }, quarter) } },
  {
    tables: [{ id: 2301, keep: { Ind_BYPCH_STS: /^2021=100$/ } }],
    series: {
      "ctx-industry": industry("B-E36"),
      "ind-clothes": industry("C14"),
      "ind-chemicals": industry("C20"),
      "ind-metals": industry("C24"),
      "ind-electrical": industry("C27"),
      "ind-machinery": industry("C28"),
      "ind-vehicles": industry("C29"),
    },
  },
  { tables: [{ id: 1102 }], series: { "ind-producer-prices": pick({ IND_NOM: /^B-E36 / }, roman) } },
  { tables: [{ id: 2292, keep: { STS_LA: /^2021=100$/ } }], series: { "ind-construction": pick({ NACE2008SCL: /^F / }, roman) } },
  { tables: [{ id: 2295, keep: { STS_LA: /^2021=100$/ } }], series: { "ctx-retail": pick({ NACE2008SCL: /^G47 / }, roman) } },
  {
    tables: [{ id: 1153, keep: { LFS_LCI_Type: /^LCI_T / , Labour_Strind_1: /^Index/, Labour_Strind: /^Not/ } }],
    series: { "labour-cost": pick({ NACE2008SCL: /^B-S / }, quarter) },
  },
  { tables: [{ id: 1145 }], rule: { abs: 0.11 }, series: { "ctx-vacancies": pick({ Labour_Strind: "Job vacancy rate", NACE2008A21: "Total" }, quarter) } },
  {
    tables: [{ id: 2756, keep: { Price_Index_Rates: /^At average 2020 prices$/ } }],
    rule: {
      abs: 0.15,
      notes: { bg: "Изчислено от нас по БВП в постоянни цени, както го публикува НСИ.", en: "Calculated by us from GDP in constant prices as published by NSI." },
    },
    series: { "gdp-growth": (rows) => yearlyGrowth(obs(where(rows, { GDP_FU: "Gross Domestic Product" }), quarter)) },
  },

  {
    tables: [{ id: 1062, keep: { Residence: /^Total$/, GenderID: /^Total$/, EKATTE: /^(BG Total|[A-Z]{3} )/ } }],
    rule: { from: AFTER_CENSUS },
    series: {
      "pop-total": pick({ EKATTE: /^BG / }, nextYear),
      ...Object.fromEntries(Object.entries(NSI_DISTRICT_TO_NUTS3).map(([code, nuts]) => [`pop-district-${nuts.toLowerCase()}`, pick({ EKATTE: new RegExp(`^${code} `) }, nextYear)])),
    },
  },
  {
    tables: [{ id: 527, keep: { EKATTE: /^Total for the country$/ } }],
    series: {
      "pop-births": pick({ DemoInd: /^Live births/ }),
      "pop-deaths": pick({ DemoInd: /^Deaths/ }),
      "pop-natural": pick({ DemoInd: /^Natural increase/ }),
    },
  },
  // before 2022 NSI leaves out the corrections made after the census
  { tables: [{ id: 120, keep: { GenderID: /^Total$/, Age: /^Total$/ } }], rule: { from: "2022" }, series: { "pop-migration": pick({ Migrants: "Migration growth" }) } },

  { tables: [{ id: 1956, keep: { Indicators: /bed places/ } }], series: { "tour-occupancy": (rows) => obs(rows.filter((r) => !/^\d{4}$/.test(r.dims.periods))) } },
  {
    tables: [{ id: 2673, keep: { periods: /^\d{4}$/, Indicators: /^(Nights spent .*(Total|by foreigners)|Bed-places .*)$/ } }],
    series: {
      "tour-beds": pick({ Indicators: /^Bed-places/, NUTS: TOTAL }),
      ...Object.fromEntries(
        Object.entries(DISTRICT_NAMES).flatMap(([name, nuts]) => [
          [`tour-district-${nuts.toLowerCase()}`, pick({ Indicators: /^Nights .*Total$/, NUTS: name })],
          [`tour-district-for-${nuts.toLowerCase()}`, pick({ Indicators: /^Nights .*by foreigners$/, NUTS: name })],
        ]),
      ),
    },
  },

  { tables: [{ id: 518, keep: { Indicators: /including all taxes/, Units: /^EUR/ } }], series: { "energy-power-price": (rows) => halves(where(rows, { ENElPrcHH: /^Band H3/ })) } },
  // NSI quotes euro per gigajoule; a kilowatt-hour is 0.0036 GJ
  { tables: [{ id: 539, keep: { Indicators: /including all taxes/, Units: /^EUR/ } }], series: { "energy-gas-price": (rows) => halves(where(rows, { ENGasPrcHH: /^Band D2/ }), 0.0036) } },
  {
    tables: [{ id: 205, keep: { Units: /^EUR/, NUTS: /^BG Total/ } }],
    // euro per decare → per hectare. NSI has since corrected a few years that Eurostat still shows as first reported
    rule: { pct: 5, misses: 0.2 },
    series: { "agri-land-price": pick({ AG_LandUse: "Arable land" }, undefined, (v) => v * 10), "agri-pasture-price": pick({ AG_LandUse: "Permanent grasland" }, undefined, (v) => v * 10) },
  },

  { tables: [{ id: 1902 }], rule: { abs: 0.11 }, series: { "edu-degree": pick({ GenderID: "Total" }) } },
  { tables: [{ id: 928 }], rule: { abs: 0.11 }, series: { "edu-leavers": pick({ GenderID: "Total" }) } },
  { tables: [{ id: 1530 }], rule: { abs: 0.11 }, series: { "edu-neet": pick({ GenderID: "Total" }) } },
  { tables: [{ id: 1339 }], series: { "edu-kindergarten": pick({ Gender_Child: "Total", Edu_Child_age: "Total" }, nextYear) } },
  { tables: [{ id: 2361 }], series: { "edu-primary": pick({ GenderID: "Total", Edu_fs: "Total", Edu_class: "I - IV grade" }, nextYear) } },

  { tables: [{ id: 83, keep: { Death_rates: /^Infant/, Residence: /^Total$/, GenderID: /^Total$/, NUTS: /^Total for the country$/ } }], series: { "health-infant": pick({}) } },
  // rates per person: before 2022 NSI divides by the population as counted before the census
  { tables: [{ id: 2169, keep: { Indicators: /per 100 000/ } }], rule: { from: "2022" }, series: { "health-beds": pick({ District_Projection: "Total" }) } },
  { tables: [{ id: 2170 }, { id: 2235 }], rule: { from: "2022" }, series: { "health-doctors": (a, b) => obs([...where(a, { Mpersonnel: "Physicians", District_Projection: "Total" }), ...where(b, { Mpersonnel_23: "Physicians", District_Projection: "Total" })], undefined, (v) => v * 10) } },
  deathJob(["total", "circulatory", "respiratory", "digestive", "external", "covid"], {}),
  deathJob(["cancer"], { notes: CANCER_NOTE }),

  {
    tables: [{ id: 2761, keep: { GFS_Annual: /^(Total revenue|Total expenditure|Net lending)/ } }, { id: 2751, keep: { Price_Index_Rates: /^Current prices$/, GDP_FU: /^Gross Domestic Product$/ } }],
    rule: {
      abs: 0.11,
      notes: { bg: "Делът е изчислен от нас по сумите, които НСИ публикува.", en: "We calculated the share from the amounts NSI publishes." },
    },
    series: { "fin-revenue": shareOfGdp(/^Total revenue/), "fin-spending": shareOfGdp(/^Total expenditure/), "fin-balance": shareOfGdp(/^Net lending/) },
  },
];

export const NSI_FIRST: ReadonlySet<string> = new Set(JOBS.flatMap((j) => Object.keys(j.series)));

export const infostatSource = (ids: number[]): Series["source"] => ({
  name: { bg: "НСИ, Инфостат", en: "NSI Infostat" },
  url: `https://www.nsi.bg/en/infostat/${ids.at(-1)}`,
  dataset: `Infostat ${ids.join(", ")}`,
});

/**
 * NSI's values in place of Eurostat's, joined to Eurostat's earlier years where NSI starts later.
 * Throws, so that Eurostat stays in use, when NSI is behind or clearly measures something else.
 */
export function preferNsi(raw: Obs[], backup: Series, source: Series["source"], rule: Rule = {}, now = new Date().toISOString()): Series {
  const nsi = raw.filter((o) => !rule.from || o.period >= rule.from).sort((a, b) => a.period.localeCompare(b.period));
  if (!nsi.length) throw new Error("no NSI values");
  if (new Set(nsi.map((o) => o.period)).size !== nsi.length) throw new Error("several NSI values for one period");
  const start = nsi[0].period, end = nsi.at(-1)!.period, theirs = backup.observations.at(-1)!.period;
  if (end < theirs) throw new Error(`NSI stops at ${end}, Eurostat has ${theirs}`);
  const at = new Map(nsi.map((o) => [o.period, o.value]));
  const shared = backup.observations.filter((o) => o.period >= start);
  const gaps = shared.filter((o) => !at.has(o.period));
  if (gaps.length) throw new Error(`NSI has no value for ${gaps.map((o) => o.period).join(", ")}`);
  if (!shared.length) throw new Error("no shared periods to compare");
  // NSI units per Eurostat unit
  const ratios = shared.filter((o) => o.value).map((o) => at.get(o.period)! / o.value).sort((a, b) => a - b);
  const scale = rule.rebase ? ratios[ratios.length >> 1] : 1;
  const off = shared.filter((o) => Math.abs(at.get(o.period)! - o.value * scale) > Math.max(rule.abs ?? 0, (Math.abs(o.value * scale) * (rule.pct ?? 0.5)) / 100) + 1e-9);
  if (off.length > shared.length * (rule.misses ?? 0.1)) throw new Error(`differs from Eurostat in ${off.length} of ${shared.length} periods, e.g. ${off.at(-1)!.period}: NSI ${at.get(off.at(-1)!.period)}, Eurostat ${off.at(-1)!.value}`);
  const before = rule.alone ? [] : backup.observations.filter((o) => o.period < start).map((o) => ({ period: o.period, value: o.value * scale }));
  const { sourceUpdated: _, ...meta } = backup;
  void _;
  const notes = [backup.notes, rule.notes].filter((n) => n !== undefined);
  return {
    ...meta,
    ...(rule.unit ? { unit: rule.unit } : {}),
    ...(notes.length ? { notes: { bg: notes.map((n) => n.bg).join(" "), en: notes.map((n) => n.en).join(" ") } } : {}),
    source,
    ...(before.length ? { earlier: { before: start, source: backup.source } } : {}),
    fetchedAt: now,
    observations: [...before, ...nsi],
  };
}
