import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchIfChanged, forget } from "../../lib/http";
import { writeSeries, writeTable } from "../../lib/store";
import { decodeNsi, NSI_DISTRICT_TO_NUTS3, parseNsiCodes, parseNsiData, type CodeNames, type NsiRecord } from "../../lib/nsiOpendata";
import { DISTRICTS } from "./population";
import type { Series, Table } from "../../../src/lib/series";

/**
 * NSI's own open data (https://www.nsi.bg/opendata/?l=bg). Adds detail that
 * Eurostat does not carry: districts and municipalities.
 *
 * NSI_OPENDATA_BASE can point at a mirror when nsi.bg is unreachable: another
 * URL (e.g. an Internet Archive copy), or a local folder (`file:///path`)
 * holding `<id>-data.csv` and `<id>-codes.csv` as downloaded from NSI. Series
 * then say in their notes that they come from a copy.
 */
const BASE = (process.env.NSI_OPENDATA_BASE ?? "https://www.nsi.bg/opendata").replace(/\/$/, "");
const MIRROR = !BASE.startsWith("https://www.nsi.bg");
const MIRROR_NOTE = {
  bg: "Изтеглено от архивно копие на отворените данни на НСИ, докато nsi.bg е недостъпен.",
  en: "Taken from an archived copy of NSI open data while nsi.bg was unreachable.",
};

const src = (id: number): Series["source"] => ({
  name: { bg: "НСИ, отворени данни", en: "NSI open data" },
  url: "https://www.nsi.bg/opendata/?l=bg",
  dataset: `opendata ${id}`,
});

async function load(id: number): Promise<{ data: NsiRecord[]; codes: CodeNames } | null> {
  if (BASE.startsWith("file://")) {
    const dir = fileURLToPath(BASE);
    const data = parseNsiData(decodeNsi(fs.readFileSync(path.join(dir, `${id}-data.csv`))));
    const cf = path.join(dir, `${id}-codes.csv`);
    return { data, codes: parseNsiCodes(fs.existsSync(cf) ? decodeNsi(fs.readFileSync(cf)) : "") };
  }
  const dataUrl = `${BASE}/getopendata.php?l=en&id=${id}`;
  const buf = await fetchIfChanged(dataUrl);
  if (!buf) return null; // unchanged
  try {
    const text = decodeNsi(buf);
    if (/<html/i.test(text.slice(0, 500))) throw new Error("got an HTML page instead of CSV (site down?)");
    const data = parseNsiData(text);
    if (!data.length) throw new Error("no rows");
    const codesBuf = await fetchIfChanged(`${BASE}/getcodelists.php?l=en&id=${id}`, {}, true);
    const codes = parseNsiCodes(codesBuf ? decodeNsi(codesBuf) : "");
    return { data, codes };
  } catch (e) {
    forget(dataUrl);
    throw e;
  }
}

const note = (n?: Series["notes"]) => (MIRROR ? { bg: [n?.bg, MIRROR_NOTE.bg].filter(Boolean).join(" "), en: [n?.en, MIRROR_NOTE.en].filter(Boolean).join(" ") } : n);

/** 654: building permits for new buildings, by district, quarterly. */
async function permits(): Promise<string[]> {
  const got = await load(654);
  if (!got) return [];
  // residential buildings (1), number of dwellings (5) / gross floor area (6)
  const pick = (measure: string, district: string) =>
    got.data
      .filter((r) => r.dims.BUILD_Permit === "1" && r.dims.BUILD_Permit1 === measure && r.dims.District_Projection === district)
      .map((r) => ({ period: r.period, value: r.value }));
  const changed: string[] = [];
  const base = { freq: "Q" as const, source: src(654), fetchedAt: new Date().toISOString() };
  const national: Series[] = [
    {
      ...base,
      id: "nsi-permits-dwellings",
      title: { bg: "Жилища в издадени разрешения за строеж", en: "Dwellings in building permits issued" },
      unit: { bg: "жилища", en: "dwellings" },
      decimals: 0,
      group: "nsi-permits",
      notes: note({ bg: "Брой жилища в новите жилищни сгради, за които са издадени разрешения през тримесечието.", en: "Dwellings in new residential buildings granted a permit during the quarter." }),
      observations: pick("5", "BG"),
    },
    {
      ...base,
      id: "nsi-permits-area",
      title: { bg: "Разгъната площ в разрешенията за жилищни сгради", en: "Floor area in residential building permits" },
      unit: { bg: "кв. м", en: "sq m" },
      decimals: 0,
      group: "nsi-permits",
      notes: note(undefined),
      observations: pick("6", "BG"),
    },
  ];
  for (const s of national) if (s.observations.length && writeSeries(s)) changed.push(s.id);
  for (const [code, nuts] of Object.entries(NSI_DISTRICT_TO_NUTS3)) {
    const d = DISTRICTS[nuts];
    const obs = pick("5", code);
    if (!obs.length) continue;
    const s: Series = {
      ...base,
      id: `nsi-permits-district-${nuts.toLowerCase()}`,
      title: { bg: `Жилища в разрешения за строеж: ${d.bg}`, en: `Dwellings in building permits: ${d.en}` },
      unit: { bg: "жилища", en: "dwellings" },
      decimals: 0,
      group: "nsi-permits-district",
      dims: { nuts3: nuts },
      unlisted: true,
      noForecast: true,
      notes: note(undefined),
      observations: obs,
    };
    if (writeSeries(s)) changed.push(s.id);
  }
  return changed;
}

/** Knezha moved from Vratsa to Pleven district in 2001 and got a new code. */
const RECODED: Record<string, string> = { VRC19: "PVN39" };

/** 1169: population by municipality (all residents, both sexes), as one table. */
async function municipalities(): Promise<string[]> {
  const got = await load(1169);
  if (!got) return [];
  const names = got.codes.get("EKATTE") ?? new Map();
  const rows = new Map<string, Table["rows"][number]>();
  for (const r of got.data) {
    const code = RECODED[r.dims.EKATTE] ?? r.dims.EKATTE;
    if (!code || code.length !== 5 || r.dims.Residence !== "0" || r.dims.GenderID !== "0") continue;
    const nm = names.get(code);
    if (!rows.has(code))
      rows.set(code, {
        code,
        parent: NSI_DISTRICT_TO_NUTS3[code.slice(0, 3)],
        name: nm ? { bg: nm.bg, en: nm.en } : { bg: code, en: code },
        values: {},
      });
    rows.get(code)!.values[r.period] = r.value;
  }
  if (!rows.size) throw new Error("1169: no municipality rows");
  const periods = [...new Set([...rows.values()].flatMap((r) => Object.keys(r.values)))];
  const t: Table = {
    id: "pop-municipality",
    title: { bg: "Население по общини", en: "Population by municipality" },
    unit: { bg: "души", en: "people" },
    source: src(1169),
    fetchedAt: new Date().toISOString(),
    notes: note({ bg: "Население към 31 декември.", en: "Population on 31 December." }),
    periods,
    rows: [...rows.values()],
  };
  return writeTable(t) ? ["table:pop-municipality"] : [];
}

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  for (const [name, job] of [["654 permits", permits], ["1169 municipalities", municipalities]] as const) {
    try {
      changed.push(...(await job()));
    } catch (e) {
      errors.push(`${name}: ${(e as Error).message}`);
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
