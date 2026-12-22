import { fetchIfChanged, forget, FORCE } from "../../lib/http";
import { parseCsv } from "../../lib/csv";
import { readSeries, writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";

/**
 * ECB Data Portal mirrors BNB's interest-rate and balance-sheet statistics for
 * Bulgaria (same numbers, keyless API, stable keys). Monthly.
 *
 * Euro changeover: until Dec 2025 loans were reported separately by currency
 * (BGN-denominated in BGN, EUR-denominated in EUR). We convert BGN at the fixed
 * rate 1.95583 and add the parts; rates are volume-weighted across currencies.
 */
const BGN_PER_EUR = 1.95583;
export const MIR = "https://data-api.ecb.europa.eu/service/data/MIR/";
export const BSI = "https://data-api.ecb.europa.eu/service/data/BSI/";
const K = {
  volBGN: `${MIR}M.BG.B.A2C.A.B.A.2250.BGN.N`,
  volEUR: `${MIR}M.BG.B.A2C.A.B.A.2250.EUR.N`,
  rateBGN: `${MIR}M.BG.B.A2C.A.R.A.2250.BGN.N`,
  rateEUR: `${MIR}M.BG.B.A2C.A.R.A.2250.EUR.N`,
  stock: `${BSI}M.BG.N.A.A22.A.1.U2.2250.Z01.E`,
};

export async function get(url: string, force: boolean, extra = ""): Promise<Map<string, number> | null> {
  const full = `${url}?format=csvdata${extra}`;
  const buf = await fetchIfChanged(full, {}, force);
  if (!buf) return null;
  const [head, ...rows] = parseCsv(buf.toString("utf8"));
  const ti = head.indexOf("TIME_PERIOD"), vi = head.indexOf("OBS_VALUE");
  if (ti < 0 || vi < 0) {
    forget(full);
    throw new Error(`unexpected ECB CSV for ${url}`);
  }
  return new Map(rows.filter((r) => r[vi] !== "" && r[vi] !== "NaN").map((r) => [r[ti], Number(r[vi])]));
}

export const src = (keys: string[]): Series["source"] => ({
  name: { bg: "БНБ (чрез ЕЦБ)", en: "BNB (via ECB)" },
  url: "https://data.ecb.europa.eu/data/datasets/MIR",
  dataset: keys.map((k) => k.replace(/^.*\/data\//, "").replace("/", ".")).join(" + "),
});

export async function run(): Promise<string[]> {
  // Fetch all parts; if any changed, re-fetch the rest so we can recombine.
  const first = await Promise.all(Object.values(K).map((u) => get(u, FORCE)));
  const anyChanged = first.some(Boolean);
  const missingOutputs = ["mortgage-new-volume", "mortgage-rate", "mortgage-outstanding"].some((id) => !readSeries(id));
  if (!anyChanged && !missingOutputs) return [];
  const parts = await Promise.all(Object.values(K).map((u, i) => first[i] ?? get(u, true)));
  const [volBGN, volEUR, rateBGN, rateEUR, stock] = parts as Map<string, number>[];

  const periods = [...new Set([...volBGN.keys(), ...volEUR.keys()])].sort();
  const volume = periods.map((p) => ({ period: p, value: (volBGN.get(p) ?? 0) / BGN_PER_EUR + (volEUR.get(p) ?? 0) }));
  const rate = periods
    .map((p) => {
      const vb = (volBGN.get(p) ?? 0) / BGN_PER_EUR, ve = volEUR.get(p) ?? 0;
      const rb = rateBGN.get(p), re = rateEUR.get(p);
      const w = (rb !== undefined ? vb : 0) + (re !== undefined ? ve : 0);
      if (!w) return null;
      return { period: p, value: ((rb ?? 0) * (rb !== undefined ? vb : 0) + (re ?? 0) * (re !== undefined ? ve : 0)) / w };
    })
    .filter((x): x is { period: string; value: number } => x !== null);

  const now = new Date().toISOString();
  const changed: string[] = [];
  const out: Series[] = [
    {
      id: "mortgage-new-volume",
      title: { bg: "Нови жилищни кредити", en: "New housing loans" },
      unit: { bg: "млн. €", en: "€ million" },
      freq: "M",
      decimals: 0,
      group: "mortgage",
      source: src([K.volBGN, K.volEUR]),
      notes: { bg: "До 2025 г. сбор от кредитите в лева (по 1,95583) и в евро.", en: "Until 2025, the sum of lev loans (at 1.95583) and euro loans." },
      fetchedAt: now,
      observations: volume,
    },
    {
      id: "mortgage-rate",
      title: { bg: "Лихва по нови жилищни кредити", en: "Interest rate on new housing loans" },
      unit: { bg: "% годишно", en: "% a year" },
      kind: "rate",
      freq: "M",
      decimals: 2,
      group: "mortgage",
      source: src([K.rateBGN, K.rateEUR]),
      notes: { bg: "До 2025 г. средно претеглена лихва по кредитите в лева и в евро.", en: "Until 2025, volume-weighted across lev and euro loans." },
      fetchedAt: now,
      observations: rate,
    },
    {
      id: "mortgage-outstanding",
      title: { bg: "Общо жилищни кредити (салдо)", en: "Housing loans outstanding" },
      unit: { bg: "млн. €", en: "€ million" },
      freq: "M",
      decimals: 0,
      group: "mortgage",
      source: { ...src([K.stock]), url: "https://data.ecb.europa.eu/data/datasets/BSI" },
      fetchedAt: now,
      observations: [...stock.entries()].map(([period, value]) => ({ period, value })),
    },
  ];
  for (const s of out) if (writeSeries(s)) changed.push(s.id);
  return changed;
}
