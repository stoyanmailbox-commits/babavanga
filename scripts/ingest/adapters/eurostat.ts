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
        source: { name: { bg: "Евростат", en: "Eurostat" }, url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`, dataset },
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
