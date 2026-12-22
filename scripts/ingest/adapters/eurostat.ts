import { fetchIfChanged, forget, FORCE } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { hasEurostat, writeEurostat } from "../../lib/store";
import type { Series } from "../../../src/lib/series";
import type { Obs } from "../../../src/lib/forecast";
import type { L10n } from "../../../src/lib/i18n";

/** Config-driven Eurostat series for Bulgaria (one series per definition). */
const PCT = { bg: "%", en: "%" };
const I21 = { bg: "индекс, 2021 = 100", en: "index, 2021 = 100" };
const I25 = { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" };
const AVG = { bg: "дългосрочна средна = 100", en: "long-run average = 100" };
const BAL = { bg: "баланс: оптимисти минус песимисти", en: "balance: optimists minus pessimists" };

export type Def = Omit<Series, "observations" | "fetchedAt" | "source"> & {
  dataset: string;
  filters: Record<string, string>;
  /** source publishes half-years: store the average of the two halves, full years only */
  halfYears?: boolean;
  /** first period to keep, e.g. where the years before it are patchy */
  since?: string;
  /** whom to credit, when Bulgaria's figures do not come from the statistics office */
  credit?: L10n;
};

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
  // Economy-wide context: inputs to the indicator model (src/lib/indicators.ts); some also shown on the labour page.
  ...(
    [
      ["ctx-sentiment", "ei_bssi_m_r2", { geo: "BG", indic: "BS-ESI-I", s_adj: "SA" }, "Икономически нагласи, България", "Economic sentiment, Bulgaria", "M", "level", AVG, false],
      ["ctx-sentiment-eu", "ei_bssi_m_r2", { geo: "EU27_2020", indic: "BS-ESI-I", s_adj: "SA" }, "Икономически нагласи, ЕС", "Economic sentiment, EU", "M", "level", AVG, false],
      ["ctx-consumer", "ei_bsco_m", { geo: "BG", indic: "BS-CSMCI", s_adj: "SA", unit: "BAL" }, "Доверие на потребителите", "Consumer confidence", "M", "rate", BAL, false],
      ["ctx-builders", "ei_bsbu_m_r2", { geo: "BG", indic: "BS-CCI-BAL", s_adj: "SA" }, "Доверие на строителите", "Builders' confidence", "M", "rate", BAL, false],
      ["ctx-euribor", "irt_st_m", { geo: "EA", int_rt: "IRT_M3" }, "Тримесечен Euribor", "3-month Euribor", "M", "rate", PCT, false],
      ["ctx-industry", "sts_inpr_m", { geo: "BG", nace_r2: "B-D", s_adj: "SCA", unit: "I21" }, "Промишлено производство", "Industrial production", "M", "level", I21, true],
      ["ctx-retail", "sts_trtu_m", { geo: "BG", nace_r2: "G47", s_adj: "SCA", unit: "I21", indic_bt: "VOL_SLS" }, "Продажби на дребно (обем)", "Retail sales (volume)", "M", "level", I21, true],
      ["ctx-employment", "lfsi_emp_q", { geo: "BG", indic_em: "EMP_LFS", s_adj: "SA", sex: "T", age: "Y20-64", unit: "PC_POP" }, "Заетост (20–64 г.)", "Employment rate (20–64)", "Q", "rate", PCT, true],
      ["ctx-vacancies", "jvs_q_nace2", { geo: "BG", nace_r2: "B-S", s_adj: "NSA", indic_em: "JVR", sizeclas: "TOTAL" }, "Свободни работни места", "Job vacancy rate", "Q", "rate", PCT, false],
      ["ctx-gdp-eu", "namq_10_gdp", { geo: "EU27_2020", unit: "CLV_PCH_SM", s_adj: "SCA", na_item: "B1GQ" }, "Растеж на БВП, ЕС", "GDP growth, EU", "Q", "rate", PCT, false],
      ["ctx-hicp-eu", "prc_hicp_minr", { geo: "EU27_2020", coicop18: "TOTAL", unit: "I25" }, "Потребителски цени, ЕС", "Consumer prices, EU", "M", "level", I25, false],
    ] as const
  ).map(
    ([id, dataset, filters, bg, en, freq, kind, unit, fc]): Def => ({
      id,
      dataset,
      filters: { ...filters },
      title: { bg, en },
      unit,
      kind,
      freq,
      decimals: 1,
      group: "context",
      ...(fc ? {} : { noForecast: true }),
    }),
  ),
];

const normPeriod = (p: string) => p.replace(/^(\d{4})M(\d{2})$/, "$1-$2").replace(/^(\d{4})Q(\d)$/, "$1-Q$2");

/** "2025-S1", "2025-S2" → the 2025 average; a year with one half is left out. */
export function yearsFromHalves(obs: Obs[]): Obs[] {
  const by = new Map<string, number[]>();
  for (const o of obs) {
    const y = o.period.slice(0, 4);
    by.set(y, [...(by.get(y) ?? []), o.value]);
  }
  return [...by].filter(([, v]) => v.length === 2).map(([period, v]) => ({ period, value: (v[0] + v[1]) / 2 }));
}

async function runDef(d: Def): Promise<boolean> {
  const url = eurostatUrl(d.dataset, d.filters);
  try {
    const buf = await fetchIfChanged(url, {}, FORCE || !hasEurostat(d.id)); // a missing file is always fetched again
    if (!buf) return false;
    const js: JsonStat = JSON.parse(buf.toString("utf8"));
    const parts = decode(js);
    if (parts.length !== 1) throw new Error(`expected 1 series, got ${parts.length}`);
    const { dataset, filters: _f, halfYears, since, credit, ...meta } = d;
    void _f;
    const obs = parts[0].obs.map((o) => ({ ...o, period: normPeriod(o.period) })).filter((o) => !since || o.period >= since);
    return writeEurostat({
      ...meta,
      source: { name: credit ?? (d.filters.geo === "BG" ? { bg: "Евростат / НСИ", en: "Eurostat / NSI" } : { bg: "Евростат", en: "Eurostat" }), url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`, dataset },
      fetchedAt: new Date().toISOString(),
      sourceUpdated: js.updated,
      observations: halfYears ? yearsFromHalves(obs) : obs,
    });
  } catch (e) {
    forget(url); // retry next run instead of treating it as "unchanged"
    throw new Error(`${d.id}: ${(e as Error).message}`);
  }
}

/** Fetches a list of definitions, a few at a time; one failure does not stop the rest. */
export async function runDefs(defs: Def[], parallel = 4): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  const queue = [...defs];
  await Promise.all(
    Array.from({ length: parallel }, async () => {
      for (let d = queue.shift(); d; d = queue.shift()) {
        try {
          if (await runDef(d)) changed.push(d.id);
        } catch (e) {
          errors.push((e as Error).message);
        }
      }
    }),
  );
  if (errors.length) throw new Error(errors.join("; ") + (changed.length ? ` (updated: ${changed.join(", ")})` : ""));
  return changed;
}

export const run = () => runDefs(DEFS);
