import { fetchIfChanged, forget } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { writeEurostat } from "../../lib/store";
import type { Series } from "../../../src/lib/series";
import { DISTRICTS } from "./population";

/**
 * Tourism in Bulgaria (NSI accommodation survey and BNB balance of payments,
 * via Eurostat): monthly nights, arrivals and occupancy, bed capacity,
 * travel receipts and spending, and nights in each of the 28 districts.
 */
const SRC = (dataset: string): Series["source"] => ({
  name: { bg: "Евростат / НСИ", en: "Eurostat / NSI" },
  url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`,
  dataset,
});
const SRC_BNB = (dataset: string): Series["source"] => ({
  name: { bg: "Евростат / БНБ", en: "Eurostat / BNB" },
  url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`,
  dataset,
});

type Meta = Omit<Series, "observations" | "fetchedAt" | "source" | "freq">;

/** COVID-19: borders closed or restricted, bridged over for modelling (data shown as published) */
const COVID: Series["shock"] = { from: "2020-03", to: "2021-12", label: { bg: "COVID-19", en: "COVID-19" } };
const COVID_A: Series["shock"] = { from: "2020", to: "2021", label: { bg: "COVID-19", en: "COVID-19" } };
type Job = {
  dataset: string;
  freq: Series["freq"];
  filters: Record<string, string | string[]>;
  map: (key: Record<string, string>) => Meta | null;
  bnb?: boolean;
};

const NIGHTS = { bg: "нощувки", en: "nights" };
const ACC = "I551-I553"; // hotels, holiday and short-stay, camping
// Monthly: hotels and similar only. The all-types monthly total has ~30 months
// withheld in 2019–2023 (confidential cells); hotels are complete since 2005
// and account for the large majority of nights.
const HOTELS = "I551";

const JOBS: Job[] = [
  {
    dataset: "tour_occ_nim",
    freq: "M",
    filters: { geo: "BG", unit: "NR", nace_r2: HOTELS, c_resid: ["TOTAL", "DOM", "FOR"] },
    map: (k) =>
      ({
        TOTAL: { notes: { bg: "Хотели и подобни места за настаняване (без къмпинги и къщи за краткосрочно настаняване), където месечните данни са пълни.", en: "Hotels and similar accommodation (excluding campsites and short-stay homes), where monthly data are complete." }, id: "tour-nights", shock: COVID, title: { bg: "Нощувки в хотели", en: "Nights spent in hotels" }, unit: NIGHTS, decimals: 0, group: "tourism" },
        FOR: { id: "tour-nights-foreign", shock: COVID, title: { bg: "Нощувки на чужденци в хотели", en: "Hotel nights by foreign visitors" }, unit: NIGHTS, decimals: 0, group: "tourism" },
        DOM: { id: "tour-nights-domestic", shock: COVID, title: { bg: "Нощувки на българи в хотели", en: "Hotel nights by Bulgarian residents" }, unit: NIGHTS, decimals: 0, group: "tourism" },
      })[k.c_resid as "TOTAL"] ?? null,
  },
  {
    dataset: "tour_occ_arm",
    freq: "M",
    filters: { geo: "BG", unit: "NR", nace_r2: HOTELS, c_resid: "TOTAL" },
    map: () => ({ id: "tour-arrivals", shock: COVID, title: { bg: "Гости в хотели", en: "Hotel guests" }, unit: { bg: "гости", en: "guests" }, decimals: 0, group: "tourism" }),
  },
  {
    dataset: "tour_occ_mnor",
    freq: "M",
    filters: { geo: "BG", accomunit: "BEDPL", unit: "PC" },
    map: () => ({ id: "tour-occupancy", shock: COVID, title: { bg: "Заетост на леглата", en: "Bed-place occupancy" }, unit: { bg: "% от леглата", en: "% of bed places" }, decimals: 1, group: "tourism", kind: "rate" as const, notes: { bg: "Нетна заетост в хотели и подобни места за настаняване.", en: "Net occupancy in hotels and similar accommodation." } }),
  },
  {
    dataset: "tour_cap_nat",
    freq: "A",
    filters: { geo: "BG", unit: "NR", nace_r2: ACC, accomunit: "BEDPL" },
    map: () => ({ id: "tour-beds", shock: COVID_A, title: { bg: "Легла в места за настаняване", en: "Bed places in tourist accommodation" }, unit: { bg: "легла", en: "bed places" }, decimals: 0, group: "tourism" }),
  },
  {
    dataset: "bop_its6_det",
    freq: "A",
    bnb: true,
    filters: { geo: "BG", currency: "MIO_EUR", bop_item: "SD", stk_flow: ["CRE", "DEB"], partner: "WRL_REST" },
    map: (k) =>
      ({
        CRE: { id: "tour-receipts", shock: COVID_A, title: { bg: "Приходи от чуждестранни пътувания", en: "Earnings from foreign visitors" }, unit: { bg: "млн. €", en: "€ million" }, decimals: 0, group: "tourism", notes: { bg: "Колко са похарчили чужденците в България (платежен баланс, „Пътувания“).", en: "What foreign visitors spent in Bulgaria (balance of payments, travel)." } },
        DEB: { id: "tour-spending", shock: COVID_A, title: { bg: "Разходи на българи в чужбина", en: "Bulgarians' spending abroad" }, unit: { bg: "млн. €", en: "€ million" }, decimals: 0, group: "tourism", notes: { bg: "Колко са похарчили българите при пътувания в чужбина.", en: "What Bulgarians spent travelling abroad." } },
      })[k.stk_flow as "CRE"] ?? null,
  },
  {
    dataset: "tour_occ_nin2",
    freq: "A",
    filters: { geo: Object.keys(DISTRICTS), unit: "NR", nace_r2: ACC, c_resid: ["TOTAL", "FOR"] },
    map: (k) => {
      const d = DISTRICTS[k.geo];
      if (!d || !["TOTAL", "FOR"].includes(k.c_resid)) return null;
      const f = k.c_resid === "FOR";
      return {
        id: `tour-district-${f ? "for-" : ""}${k.geo.toLowerCase()}`,
        title: { bg: `${f ? "Нощувки на чужденци" : "Нощувки"}: ${d.bg}`, en: `${f ? "Foreign nights" : "Nights"}: ${d.en}` },
        unit: NIGHTS,
        decimals: 0,
        group: f ? "tour-district-for" : "tour-district",
        dims: { nuts3: k.geo },
        unlisted: true,
        noForecast: true, // a dozen yearly values, two of them in the pandemic
      };
    },
  },
];

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  for (const j of JOBS) {
    const url = eurostatUrl(j.dataset, j.filters);
    try {
      const buf = await fetchIfChanged(url);
      if (!buf) continue;
      const js: JsonStat = JSON.parse(buf.toString("utf8"));
      const parts = decode(js);
      if (!parts.length) throw new Error("no data");
      for (const { key, obs } of parts) {
        const meta = j.map(key);
        if (!meta) continue;
        const ok = writeEurostat({ ...meta, freq: j.freq, source: j.bnb ? SRC_BNB(j.dataset) : SRC(j.dataset), fetchedAt: new Date().toISOString(), sourceUpdated: js.updated, observations: obs });
        if (ok) changed.push(meta.id);
      }
    } catch (e) {
      forget(url);
      errors.push(`${j.dataset}: ${(e as Error).message}`);
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
