import { fetchIfChanged, forget, FORCE } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { hasTable, writeTable } from "../../lib/store";
import type { Table } from "../../../src/lib/series";
import type { L10n } from "../../../src/lib/i18n";

/** Tables behind the calculators: how pay, household income and ages are spread. */
type Part = { dataset: string; filters: Record<string, string | string[]>; row: (key: Record<string, string>) => string | null };
type Def = { id: string; title: L10n; unit: L10n; notes?: L10n; parts: Part[]; expect: number };

const same = (s: string): L10n => ({ bg: s, en: s });
const PAY_NOTE = {
  bg: "Наети в икономиката без държавната администрация, фирми от всякакъв размер, октомври.",
  en: "Employees outside public administration, firms of every size, October.",
};

const DEFS: Def[] = [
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
];

/** Y_LT1 → 000, Y37 → 037, Y_OPEN → 100; totals and bands → null */
export function ageCode(age: string): string | null {
  if (age === "Y_LT1") return "000";
  if (age === "Y_OPEN") return "100";
  const m = /^Y(\d{1,2})$/.exec(age);
  return m ? m[1].padStart(3, "0") : null;
}

/** Only recent years are used by the tools; older ones would only bloat the file. */
const KEEP: Record<string, number> = { "age-structure": 1, "life-table": 1, "income-cutoffs": 2, "min-wage": 24 };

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
      source: { name: { bg: "Евростат / НСИ", en: "Eurostat / NSI" }, url: `https://ec.europa.eu/eurostat/databrowser/view/${d.parts[0].dataset}/default/table`, dataset: [...new Set(d.parts.map((p) => p.dataset))].join(", ") },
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

export async function run(): Promise<string[]> {
  const res = await Promise.allSettled(DEFS.map(build));
  const changed = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const errors = res.flatMap((r) => (r.status === "rejected" ? [(r.reason as Error).message] : []));
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
