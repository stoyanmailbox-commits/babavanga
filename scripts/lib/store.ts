import fs from "node:fs";
import path from "node:path";
import type { Series } from "../../src/lib/series";
import { NSI_FIRST } from "./nsiFirst";

const DIR = path.join("data", "series");

/** Eurostat's copy of the series we take from NSI first (see adapters/nsi-first.ts). */
const BACKUP = path.join("data", "eurostat");

export const readSeries = (id: string) => read(DIR, id);
export const readBackup = (id: string) => read(BACKUP, id);

function read(dir: string, id: string): Series | null {
  const f = path.join(dir, `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

/** Writes a series; returns true if its data or metadata changed. */
export const writeSeries = (s: Series) => write(DIR, s);

/** For Eurostat adapters: a series that NSI publishes too is kept aside as the backup. */
export const writeEurostat = (s: Series) => write(NSI_FIRST.has(s.id) ? BACKUP : DIR, s);
export const hasEurostat = (id: string) => (NSI_FIRST.has(id) ? readBackup(id) : readSeries(id)) !== null;

function write(dir: string, s: Series): boolean {
  s.observations = s.observations.map((o) => ({ period: o.period, value: Math.round(o.value * 1e4) / 1e4 }));
  fs.mkdirSync(dir, { recursive: true });
  s.observations.sort((a, b) => a.period.localeCompare(b.period));
  const prev = read(dir, s.id);
  // compare everything except the fetch timestamp: metadata changes count too
  const strip = (x: Series) => JSON.stringify({ ...x, fetchedAt: undefined });
  if (prev && strip(prev) === strip(s)) return false;
  fs.writeFileSync(path.join(dir, `${s.id}.json`), JSON.stringify(s, null, 1) + "\n");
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
