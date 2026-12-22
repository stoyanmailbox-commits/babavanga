import type { Freq, Forecast, Obs } from "./forecast";
import type { L10n } from "./i18n";

/** One time series as stored in data/series/<id>.json (written by scripts/ingest). */
export type Series = {
  id: string;
  title: L10n;
  unit: L10n;
  freq: Freq;
  decimals?: number;
  source: { name: L10n; url: string; dataset?: string };
  /** where the periods before `before` come from, when the main source starts later */
  earlier?: { before: string; source: Series["source"] };
  /** ISO timestamp of when we fetched it */
  fetchedAt: string;
  /** when the publisher says it last changed, if known */
  sourceUpdated?: string;
  observations: Obs[];
  /** group key for related series, e.g. one series per city */
  group?: string;
  dims?: Record<string, string>;
  notes?: L10n;
  /** "rate": the value is itself a percentage → changes shown in percentage points */
  kind?: "level" | "rate";
  /** forecast horizon in years (default 1) */
  forecastYears?: number;
  /** official projection, not measured data: never forecast, never in the accuracy table */
  projection?: boolean;
  /** hide from site-wide lists (accuracy table, data inventory), e.g. one of 28 district series */
  unlisted?: boolean;
  /** never forecast (e.g. small, lumpy counts where a trend means little) */
  noForecast?: boolean;
  /** keep out of the pool of inputs to other forecasts (src/lib/indicators.ts) */
  noIndicator?: boolean;
  /** one-off shock (e.g. COVID-19) bridged over for modelling only; inclusive periods */
  shock?: { from: string; to: string; label: L10n };
};

export type SeriesWithForecast = Series & { forecast: Forecast | null };

/**
 * A wide table (one row per area, one value per period), for data with many
 * small areas, e.g. 265 municipalities, where one file per series would be noise.
 */
export type Table = {
  id: string;
  title: L10n;
  unit: L10n;
  source: Series["source"];
  fetchedAt: string;
  notes?: L10n;
  periods: string[];
  rows: { code: string; parent?: string; name: L10n; values: Record<string, number> }[];
};
