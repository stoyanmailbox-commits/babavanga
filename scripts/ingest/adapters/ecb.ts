import { fetchIfChanged } from "../../lib/http";
import { parseCsv } from "../../lib/csv";
import { writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";

/**
 * ECB Data Portal mirrors BNB's monetary & interest-rate statistics for Bulgaria
 * (same numbers, keyless API, stable keys). Monthly, in EUR.
 */
type Def = Omit<Series, "observations" | "fetchedAt" | "source" | "freq"> & { flow: string; key: string; scale?: number };

const DEFS: Def[] = [
  {
    id: "mortgage-new-volume",
    flow: "MIR",
    key: "M.BG.B.A2C.A.B.A.2250.EUR.N",
    title: { bg: "Нови жилищни кредити", en: "New housing loans" },
    unit: { bg: "млн. €", en: "€ million" },
    decimals: 0,
    group: "mortgage",
  },
  {
    id: "mortgage-rate",
    flow: "MIR",
    key: "M.BG.B.A2C.A.R.A.2250.EUR.N",
    title: { bg: "Лихва по нови жилищни кредити", en: "Interest rate on new housing loans" },
    unit: { bg: "% годишно", en: "% a year" },
    decimals: 2,
    group: "mortgage",
  },
  {
    id: "mortgage-outstanding",
    flow: "BSI",
    key: "M.BG.N.A.A22.A.1.U2.2250.Z01.E",
    title: { bg: "Общо жилищни кредити (салдо)", en: "Housing loans outstanding" },
    unit: { bg: "млн. €", en: "€ million" },
    decimals: 0,
    group: "mortgage",
  },
];

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  for (const d of DEFS) {
    const url = `https://data-api.ecb.europa.eu/service/data/${d.flow}/${d.key}?format=csvdata`;
    const buf = await fetchIfChanged(url);
    if (!buf) continue;
    const [head, ...rows] = parseCsv(buf.toString("utf8"));
    const ti = head.indexOf("TIME_PERIOD"), vi = head.indexOf("OBS_VALUE");
    if (ti < 0 || vi < 0) throw new Error(`unexpected ECB CSV for ${d.key}`);
    const observations = rows
      .filter((r) => r[vi] !== "" && r[vi] !== "NaN")
      .map((r) => ({ period: r[ti], value: Number(r[vi]) * (d.scale ?? 1) }));
    const { flow, key, scale: _s, ...meta } = d;
    void _s;
    if (
      writeSeries({
        ...meta,
        freq: "M",
        source: {
          name: { bg: "БНБ (чрез ЕЦБ)", en: "BNB (via ECB)" },
          url: `https://data.ecb.europa.eu/data/datasets/${flow}/${flow}.${key}`,
          dataset: `${flow}.${key}`,
        },
        fetchedAt: new Date().toISOString(),
        observations,
      })
    )
      changed.push(d.id);
  }
  return changed;
}
