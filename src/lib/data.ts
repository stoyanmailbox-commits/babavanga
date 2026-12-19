// Build-time data access: reads data/series/*.json and data/forecasts.json.
// Server-only (runs during `next build`); pages pass plain JSON to client charts.
import fs from "node:fs";
import path from "node:path";
import type { Forecast } from "./forecast";
import type { Series, SeriesWithForecast } from "./series";

const root = process.cwd();
let cache: Map<string, SeriesWithForecast> | null = null;

function loadAll() {
  if (cache) return cache;
  cache = new Map();
  const dir = path.join(root, "data", "series");
  const fcFile = path.join(root, "data", "forecasts.json");
  const fcs: Record<string, Forecast | null> = fs.existsSync(fcFile) ? JSON.parse(fs.readFileSync(fcFile, "utf8")) : {};
  if (fs.existsSync(dir))
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const s: Series = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      cache.set(s.id, { ...s, forecast: fcs[s.id] ?? null });
    }
  return cache;
}

export const getSeries = (id: string) => loadAll().get(id) ?? null;
export const getGroup = (group: string) => [...loadAll().values()].filter((s) => s.group === group);
export const allSeries = () => [...loadAll().values()];
export function lastUpdated(): string | null {
  const ts = allSeries().map((s) => s.fetchedAt).sort();
  return ts.at(-1) ?? null;
}
