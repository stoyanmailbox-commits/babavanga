import fs from "node:fs";
import path from "node:path";
import type { Series } from "../../src/lib/series";

const DIR = path.join("data", "series");

export function readSeries(id: string): Series | null {
  const f = path.join(DIR, `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

/** Writes a series; returns true if its data or metadata changed. */
export function writeSeries(s: Series): boolean {
  s.observations = s.observations.map((o) => ({ period: o.period, value: Math.round(o.value * 1e4) / 1e4 }));
  fs.mkdirSync(DIR, { recursive: true });
  s.observations.sort((a, b) => a.period.localeCompare(b.period));
  const prev = readSeries(s.id);
  // compare everything except the fetch timestamp: metadata changes count too
  const strip = (x: Series) => JSON.stringify({ ...x, fetchedAt: undefined });
  if (prev && strip(prev) === strip(s)) return false;
  fs.writeFileSync(path.join(DIR, `${s.id}.json`), JSON.stringify(s, null, 1) + "\n");
  return true;
}

export function listSeries(): Series[] {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")));
}

const TABLES = path.join("data", "tables");

/** Writes a table; returns true if anything but the fetch time changed. */
export function writeTable(t: import("../../src/lib/series").Table): boolean {
  fs.mkdirSync(TABLES, { recursive: true });
  t.rows.sort((a, b) => a.code.localeCompare(b.code));
  t.periods.sort();
  const f = path.join(TABLES, `${t.id}.json`);
  const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
  const strip = (x: unknown) => JSON.stringify({ ...(x as object), fetchedAt: undefined });
  if (prev && strip(prev) === strip(t)) return false;
  fs.writeFileSync(f, JSON.stringify(t) + "\n");
  return true;
}

export const hasTable = (id: string) => fs.existsSync(path.join(TABLES, `${id}.json`));
