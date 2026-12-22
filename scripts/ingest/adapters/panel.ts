import fs from "node:fs";
import path from "node:path";
import { fetchIfChanged, forget } from "../../lib/http";
import { parseCsv } from "../../lib/csv";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import type { HousingPanel, RatesPanel } from "../../../src/lib/panel";

/**
 * Other countries' house prices, home sales and mortgage rates, plus the euro-area
 * yield curve. Inputs to the models in src/lib/panel.ts, not shown as series.
 * Eurostat: prc_hpi_q, prc_hpi_hsnq. ECB: MIR (rates), YC (yield curve), FM (key rates).
 */
const DIR = path.join("data", "panel");
const ECB = "https://data-api.ecb.europa.eu/service/data/";
const U = {
  prices: eurostatUrl("prc_hpi_q", { purchase: "TOTAL", unit: "I15_Q" }),
  sales: eurostatUrl("prc_hpi_hsnq", { purchase: "TOTAL", unit: "RCH_A" }),
  euribor: eurostatUrl("irt_st_m", { geo: "EA", int_rt: "IRT_M3" }),
  mortgage: `${ECB}MIR/M..B.A2C.A.R.A.2250.EUR.N?format=csvdata&detail=dataonly`,
  short: `${ECB}YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_3M?format=csvdata&detail=dataonly`,
  forward: `${ECB}YC/B.U2.EUR.4F.G_N_A.SV_C_YM.IF_1Y?format=csvdata&detail=dataonly`,
  policy: `${ECB}FM/B.U2.EUR.4F.KR.DFR.LEV?format=csvdata&detail=dataonly`,
};
type Nested = Record<string, Record<string, number>>;
const round = (v: number) => Math.round(v * 1e3) / 1e3;

/** JSON-stat with every country in it → { geo: { period: value } }. */
const byGeo = (buf: Buffer): Nested =>
  Object.fromEntries(decode(JSON.parse(buf.toString("utf8")) as JsonStat).map(({ key, obs }) => [key.geo, Object.fromEntries(obs.map((o) => [o.period, o.value]))]));

function csv(buf: Buffer): { key: string; period: string; value: number }[] {
  const [head, ...rows] = parseCsv(buf.toString("utf8"));
  const k = head.indexOf("KEY"), t = head.indexOf("TIME_PERIOD"), v = head.indexOf("OBS_VALUE");
  if (k < 0 || t < 0 || v < 0) throw new Error("unexpected ECB CSV");
  return rows.filter((r) => r[v] !== undefined && r[v] !== "" && r[v] !== "NaN").map((r) => ({ key: r[k], period: r[t], value: Number(r[v]) }));
}

/** Daily → monthly mean. */
function monthly(buf: Buffer): Record<string, number> {
  const by: Record<string, number[]> = {};
  for (const o of csv(buf)) (by[o.period.slice(0, 7)] ??= []).push(o.value);
  return Object.fromEntries(Object.entries(by).map(([m, v]) => [m, v.reduce((a, b) => a + b, 0) / v.length]));
}

/** Every part of a file, or null when none changed and the file exists. */
async function parts<K extends keyof typeof U>(file: string, keys: K[]): Promise<Record<K, Buffer> | null> {
  const first = await Promise.all(keys.map((k) => fetchIfChanged(U[k])));
  if (first.every((b) => b === null) && fs.existsSync(path.join(DIR, file))) return null;
  const all = await Promise.all(keys.map(async (k, i) => first[i] ?? (await fetchIfChanged(U[k], {}, true))!));
  return Object.fromEntries(keys.map((k, i) => [k, all[i]])) as Record<K, Buffer>;
}

/** Writes only when something but the fetch time changed. */
function save(file: string, data: HousingPanel | RatesPanel): boolean {
  const f = path.join(DIR, file);
  const strip = (x: object) => JSON.stringify({ ...x, fetchedAt: undefined });
  if (fs.existsSync(f) && strip(JSON.parse(fs.readFileSync(f, "utf8"))) === strip(data)) return false;
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data) + "\n");
  return true;
}

const guard = async <T>(keys: (keyof typeof U)[], f: () => Promise<T>) => {
  try {
    return await f();
  } catch (e) {
    keys.forEach((k) => forget(U[k])); // do not treat a file we failed to read as "already seen"
    throw e;
  }
};

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const now = new Date().toISOString();

  await guard(["prices", "sales"], async () => {
    const b = await parts("housing.json", ["prices", "sales"]);
    if (!b) return;
    const sales = byGeo(b.sales), all = byGeo(b.prices);
    // aggregates (EA, EU…) would count their members twice
    const geos = Object.keys(sales).filter((g) => /^[A-Z]{2}$/.test(g) && g !== "EA" && g !== "EU" && all[g]).sort();
    if (geos.length < 10) throw new Error(`only ${geos.length} countries with prices and sales`);
    const pick = (x: Nested) => Object.fromEntries(geos.map((g) => [g, x[g]]));
    if (save("housing.json", { fetchedAt: now, prices: pick(all), sales: pick(sales) })) changed.push("panel/housing");
  });

  await guard(["euribor", "mortgage", "short", "forward", "policy"], async () => {
    const b = await parts("rates.json", ["euribor", "mortgage", "short", "forward", "policy"]);
    if (!b) return;
    const mortgage: Nested = {};
    for (const o of csv(b.mortgage)) {
      const geo = o.key.split(".")[2];
      if (geo !== "U2" && o.period >= "2004-01") (mortgage[geo] ??= {})[o.period] = round(o.value);
    }
    if (Object.keys(mortgage).length < 10) throw new Error("too few countries with mortgage rates");
    const short = monthly(b.short), forward = monthly(b.forward);
    const expected = Object.fromEntries(Object.keys(short).filter((m) => forward[m] !== undefined).map((m) => [m, round(forward[m] - short[m])]));
    const euribor = Object.fromEntries(Object.entries(byGeo(b.euribor).EA).filter(([m]) => m >= "1999-01"));
    const policy = csv(b.policy).map((o) => ({ date: o.period, rate: o.value })).filter((o, i, a) => i === 0 || o.rate !== a[i - 1].rate);
    if (save("rates.json", { fetchedAt: now, mortgage, euribor, expected, policy })) changed.push("panel/rates");
  });
  return changed;
}
