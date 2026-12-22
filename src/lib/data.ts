// Build-time data access: reads data/series/*.json and data/forecasts.json.
// Server-only (runs during `next build`); pages pass plain JSON to client charts.
import fs from "node:fs";
import path from "node:path";
import type { Forecast } from "./forecast";
import type { Series, SeriesWithForecast } from "./series";
import type { DriverForecast } from "./drivers";
import type { Outlook } from "./outlook";
import type { HousingPanel, RatesPanel } from "./panel";

export type Model = Omit<DriverForecast, "samples">;

const root = process.cwd();
let cache: Map<string, SeriesWithForecast> | null = null;

// cache only in production builds; in dev, re-read so `npm run ingest` shows up on reload
const useCache = process.env.NODE_ENV === "production";

function loadAll() {
  if (cache && useCache) return cache;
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

let models: Record<string, Model> | null = null;
export function getModel(id: string): Model | null {
  if (!models || !useCache) {
    const f = path.join(root, "data", "models.json");
    models = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  }
  return models![id] ?? null;
}

/** Pooled forecast cut into scenarios (house prices, mortgage rate). */
export function getOutlook(id: string): Outlook | null {
  const f = path.join(root, "data", "outlooks.json");
  return fs.existsSync(f) ? ((JSON.parse(fs.readFileSync(f, "utf8")) as Record<string, Outlook>)[id] ?? null) : null;
}

/** Other countries' data behind the pooled forecasts. */
export function getPanel(name: "housing"): HousingPanel | null;
export function getPanel(name: "rates"): RatesPanel | null;
export function getPanel(name: string) {
  const f = path.join(root, "data", "panel", `${name}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

/** Next season's total (e.g. summer nights), summed over simulated forecast paths. */
export type SeasonOutlook = {
  year: number;
  months: number[];
  p10: number;
  p50: number;
  p90: number;
  last: number;
  lastYear: number;
  record: number;
  recordYear: number;
  probRecord: number;
  probAboveLast: number;
  history: { year: number; total: number }[];
};

let insights: Record<string, SeasonOutlook> | null = null;
export function getSeasonOutlook(id: string): SeasonOutlook | null {
  if (!insights || !useCache) {
    const f = path.join(root, "data", "insights.json");
    insights = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  }
  return insights![id] ?? null;
}

export function getTable(id: string): import("./series").Table | null {
  const f = path.join(root, "data", "tables", `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}
