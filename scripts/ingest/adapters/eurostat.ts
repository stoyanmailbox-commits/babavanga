import { fetchIfChanged, forget } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";

/** Config-driven Eurostat series for Bulgaria (one series per definition). */
type Def = Omit<Series, "observations" | "fetchedAt" | "source"> & { dataset: string; filters: Record<string, string> };

const DEFS: Def[] = [
  {
    id: "construction-cost",
    dataset: "sts_copi_q",
    filters: { geo: "BG", indic_bt: "COST", unit: "I21", s_adj: "NSA" },
    title: { bg: "Строителни разходи за нови жилищни сгради", en: "Construction costs, new residential buildings" },
    unit: { bg: "индекс, 2021 = 100", en: "index, 2021 = 100" },
    freq: "Q",
    decimals: 1,
    group: "construction",
  },
  {
    id: "building-permits-index",
    dataset: "sts_cobp_q",
    filters: { geo: "BG", s_adj: "NSA", unit: "I21", indic_bt: "BPRM_DW", cpa2_1: "CPA_F41001_X_410014" },
    title: { bg: "Разрешени за строеж жилища", en: "Dwellings granted building permits" },
    unit: { bg: "индекс, 2021 = 100", en: "index, 2021 = 100" },
    freq: "Q",
    decimals: 1,
    group: "construction",
  },
  {
    id: "rent-index",
    dataset: "prc_hicp_minr",
    filters: { geo: "BG", coicop18: "CP041", unit: "I25" },
    title: { bg: "Наеми (в потребителските цени)", en: "Rents (in consumer prices)" },
    unit: { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" },
    freq: "M",
    decimals: 1,
    group: "rent",
  },
  {
    id: "wage-annual",
    dataset: "nama_10_fte",
    filters: { geo: "BG", unit: "EUR" },
    title: { bg: "Средна годишна заплата (пълно работно време)", en: "Average annual wage (full-time equivalent)" },
    unit: { bg: "€ годишно", en: "€ a year" },
    freq: "A",
    decimals: 0,
    group: "income",
  },
  ...(
    [
      ["hicp-total", "TOTAL", "Потребителски цени (ХИПЦ), общо", "Consumer prices (HICP), all items"],
      ["hicp-food", "CP01", "Храни и безалкохолни напитки", "Food and non-alcoholic drinks"],
      ["hicp-energy", "NRG", "Енергия", "Energy"],
      ["hicp-services", "SERV", "Услуги", "Services"],
      ["hicp-utilities", "CP045", "Ток, газ и отопление", "Electricity, gas and heating"],
    ] as const
  ).map(
    ([id, code, bg, en]): Def => ({
      id,
      dataset: "prc_hicp_minr",
      filters: { geo: "BG", coicop18: code, unit: "I25" },
      title: { bg, en },
      unit: { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" },
      freq: "M",
      decimals: 1,
      group: "inflation",
    }),
  ),
  {
    id: "labour-cost",
    dataset: "lc_lci_r2_q",
    filters: { geo: "BG", unit: "I20", s_adj: "NSA", lcstruct: "D1_D4_MD5", nace_r2: "B-S" },
    title: { bg: "Разходи за труд на час", en: "Hourly labour costs" },
    unit: { bg: "индекс, 2020 = 100", en: "index, 2020 = 100" },
    freq: "Q",
    decimals: 1,
    group: "labour",
    notes: { bg: "Тримесечен показател за заплатите в икономиката (без селско стопанство и държавна администрация).", en: "Quarterly gauge of pay across the business economy." },
  },
  {
    id: "unemployment",
    dataset: "une_rt_m",
    filters: { geo: "BG", unit: "PC_ACT", s_adj: "SA", age: "TOTAL", sex: "T" },
    title: { bg: "Безработица", en: "Unemployment rate" },
    unit: { bg: "% от работната сила", en: "% of labour force" },
    kind: "rate",
    freq: "M",
    decimals: 1,
    group: "labour",
  },
  {
    id: "gdp-growth",
    dataset: "namq_10_gdp",
    filters: { geo: "BG", unit: "CLV_PCH_SM", s_adj: "NSA", na_item: "B1GQ" },
    title: { bg: "Реален растеж на БВП", en: "Real GDP growth" },
    unit: { bg: "% спрямо година по-рано", en: "% on a year earlier" },
    kind: "rate",
    freq: "Q",
    decimals: 1,
    group: "economy",
  },
];

const normPeriod = (p: string) => p.replace(/^(\d{4})M(\d{2})$/, "$1-$2").replace(/^(\d{4})Q(\d)$/, "$1-Q$2");

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  for (const d of DEFS) {
    const url = eurostatUrl(d.dataset, d.filters);
    try {
    const buf = await fetchIfChanged(url);
    if (!buf) continue;
    const js: JsonStat = JSON.parse(buf.toString("utf8"));
    const parts = decode(js);
    if (parts.length !== 1) throw new Error(`${d.id}: expected 1 series, got ${parts.length}`);
    const { dataset, filters: _f, ...meta } = d;
    void _f;
    if (
      writeSeries({
        ...meta,
        source: { name: { bg: "Евростат / НСИ", en: "Eurostat / NSI" }, url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`, dataset },
        fetchedAt: new Date().toISOString(),
        sourceUpdated: js.updated,
        observations: parts[0].obs.map((o) => ({ ...o, period: normPeriod(o.period) })),
      })
    )
      changed.push(d.id);
    } catch (e) {
      forget(url); // retry next run instead of treating it as "unchanged"
      errors.push(`${d.id}: ${(e as Error).message}`);
    }
  }
  if (errors.length) throw new Error(errors.join("; ") + (changed.length ? ` (updated: ${changed.join(", ")})` : ""));
  return changed;
}
