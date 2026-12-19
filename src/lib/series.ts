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
};

export type SeriesWithForecast = Series & { forecast: Forecast | null };
