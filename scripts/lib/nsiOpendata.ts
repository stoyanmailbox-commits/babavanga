import { parseCsv } from "./csv";

/**
 * NSI open data (https://www.nsi.bg/opendata/?l=bg): one CSV per dataset id,
 * plus code lists that name each code. Files are windows-1251 encoded.
 *
 *   getopendata.php?l=en&id=ID    RevisionColumn, <dimensions…>, periods[, periods_name], ValueColumn
 *   getcodelists.php?l=en&id=ID   Code list, Code, Name (bg), Name (en)
 */
export type NsiRecord = { dims: Record<string, string>; period: string; value: number };
export type CodeNames = Map<string, Map<string, { bg: string; en: string }>>;

export function decodeNsi(buf: Buffer | Uint8Array): string {
  const text = new TextDecoder("windows-1251").decode(buf);
  return text.replace(/^\uFEFF/, "");
}

/** "Q1".."Q4" → "2023-Q1"; months "M01"/"01" → "2023-01"; otherwise the year. */
export function nsiPeriod(year: string, name?: string): string {
  const n = (name ?? "").trim();
  const q = /^Q([1-4])$/i.exec(n) ?? /^([1-4])\s*(?:тр|q)/i.exec(n);
  if (q) return `${year}-Q${q[1]}`;
  const m = /^M?(\d{1,2})$/i.exec(n);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return `${year}-${m[1].padStart(2, "0")}`;
  return year;
}

/**
 * Parse a data CSV into records. Empty values are dropped; if the same
 * observation appears in several revisions, the highest revision wins.
 */
export function parseNsiData(text: string): NsiRecord[] {
  const rows = parseCsv(text).filter((r) => r.length > 1);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim());
  const iRev = head.indexOf("RevisionColumn");
  const iPer = head.indexOf("periods");
  const iPerName = head.indexOf("periods_name");
  const iVal = head.indexOf("ValueColumn");
  if (iPer < 0 || iVal < 0) throw new Error(`unexpected NSI columns: ${head.join(",")}`);
  const dimCols = head.map((h, i) => [h, i] as const).filter(([, i]) => ![iRev, iPer, iPerName, iVal].includes(i));
  const best = new Map<string, { rev: number; rec: NsiRecord }>();
  for (const r of rows.slice(1)) {
    const raw = (r[iVal] ?? "").trim().replace(/\s/g, "").replace(",", ".");
    if (!raw || raw === "-" || raw === "..") continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    const dims = Object.fromEntries(dimCols.map(([h, i]) => [h, (r[i] ?? "").trim()]));
    const period = nsiPeriod(r[iPer].trim(), iPerName >= 0 ? r[iPerName] : undefined);
    const key = JSON.stringify([dims, period]);
    const rev = iRev >= 0 ? Number((r[iRev] ?? "").replace(/\D/g, "")) || 0 : 0;
    const prev = best.get(key);
    if (!prev || rev >= prev.rev) best.set(key, { rev, rec: { dims, period, value } });
  }
  return [...best.values()].map((x) => x.rec);
}

export function parseNsiCodes(text: string): CodeNames {
  const out: CodeNames = new Map();
  for (const r of parseCsv(text).slice(1)) {
    const [list, code, bg, en] = r.map((x) => (x ?? "").trim());
    if (!list || !code) continue;
    if (!out.has(list)) out.set(list, new Map());
    out.get(list)!.set(code, { bg, en: en || bg });
  }
  return out;
}

/** NSI's three-letter district codes → NUTS 3 (as used by Eurostat). */
export const NSI_DISTRICT_TO_NUTS3: Record<string, string> = {
  VID: "BG311", MON: "BG312", VRC: "BG313", PVN: "BG314", LOV: "BG315",
  VTR: "BG321", GAB: "BG322", RSE: "BG323", RAZ: "BG324", SLS: "BG325",
  VAR: "BG331", DOB: "BG332", SHU: "BG333", TGV: "BG334",
  BGS: "BG341", SLV: "BG342", JAM: "BG343", SZR: "BG344",
  SOF: "BG411", SFO: "BG412", BLG: "BG413", PER: "BG414", KNL: "BG415",
  PDV: "BG421", HKV: "BG422", PAZ: "BG423", SML: "BG424", KRZ: "BG425",
};
