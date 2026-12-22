import { fetchIfChanged } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { writeEurostat } from "../../lib/store";

/** Eurostat house price index for Bulgaria (2015 = 100), quarterly, from 2005. Source data: NSI. */
const KINDS = {
  TOTAL: { id: "hpi-total", bg: "Индекс на цените на жилищата", en: "House price index" },
  DW_NEW: { id: "hpi-new", bg: "Индекс на цените: нови жилища", en: "House price index: new dwellings" },
  DW_EXST: { id: "hpi-existing", bg: "Индекс на цените: съществуващи жилища", en: "House price index: existing dwellings" },
} as const;

export async function run(): Promise<string[]> {
  const url = eurostatUrl("prc_hpi_q", { geo: "BG", unit: "I15_Q", purchase: Object.keys(KINDS) });
  const buf = await fetchIfChanged(url);
  if (!buf) return [];
  const js: JsonStat = JSON.parse(buf.toString("utf8"));
  const changed: string[] = [];
  for (const { key, obs } of decode(js)) {
    const k = KINDS[key.purchase as keyof typeof KINDS];
    if (!k) continue;
    const ok = writeEurostat({
      id: k.id,
      title: { bg: k.bg, en: k.en },
      unit: { bg: "индекс, 2015 = 100", en: "index, 2015 = 100" },
      freq: "Q",
      decimals: 1,
      group: "hpi",
      dims: { purchase: key.purchase },
      source: { name: { bg: "Евростат / НСИ", en: "Eurostat / NSI" }, url: "https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table", dataset: "prc_hpi_q" },
      fetchedAt: new Date().toISOString(),
      sourceUpdated: js.updated,
      observations: obs,
    });
    if (ok) changed.push(k.id);
  }
  return changed;
}
