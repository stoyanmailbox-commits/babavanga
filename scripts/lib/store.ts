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
