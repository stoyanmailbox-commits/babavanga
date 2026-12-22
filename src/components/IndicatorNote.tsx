import type { SeriesWithForecast } from "@/lib/series";
import type { Locale } from "@/lib/i18n";
import { getSeries } from "@/lib/data";
import { fmt } from "@/lib/format";

/**
 * Which other statistics move this forecast. Nothing when they had no say: a plain correction for
 * the trend's past misses ("bias") tells a reader nothing here, so only the methodology page explains it.
 */
export function IndicatorNote({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const ind = s.forecast?.indicators;
  if (ind?.kind !== "variables") return null;
  const bg = lang === "bg";
  // Corrections are % of the value, except for series that can go below zero (own unit)
  // and rates, where "% of a %" would mislead: those are shown in percentage points.
  const positive = s.observations.every((o) => o.value > 0);
  const points = !positive || s.kind === "rate";
  const unit = points ? (bg ? " п.п." : " pp") : "%";
  const scale = positive && points ? s.observations.at(-1)!.value / 100 : 1;
  const dec = points ? 2 : 1;
  const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v * scale), lang, dec)}${unit}`;
  // "self" and "bias" are the series' own past, not other statistics: the footnote covers them.
  const top = ind.top.filter((t) => t.id !== "self" && t.id !== "bias" && Math.abs(t.effect * scale) >= (points ? 0.005 : 0.05)).slice(0, 5);
  if (!top.length) return null;
  const b = s.forecast!.backtest;
  const miss = (mae: number | undefined, mape: number) => (points ? `${fmt(mae ?? 0, lang, dec)}${unit}` : `${fmt(mape, lang, 1)}%`);
  return (
    <details className="measure rounded-xl bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold">
        {bg ? "Кои други показатели влияят на прогнозата?" : "Which other statistics affect this forecast?"}
      </summary>
      <div className="mt-3 space-y-3">
        <p className="text-sm">
          {bg
            ? "Прогнозата продължава досегашния ход, но отчита и какво става с други показатели. В момента най-силно я променят:"
            : "The forecast continues the past path, but also takes in what other statistics are doing. Right now these change it most:"}
        </p>
        <dl className="space-y-1 text-sm">
          {top.map((t) => (
            <div key={t.id} className="flex justify-between gap-4">
              <dt>{getSeries(t.id)?.title[lang] ?? t.id}</dt>
              <dd className="whitespace-nowrap font-bold tabular-nums">{signed(t.effect)}</dd>
            </div>
          ))}
        </dl>
        {b && (
          <p className="t-small text-ink-muted">
            {bg
              ? `Това са връзки в данните, не доказани причини. С тях и с поправка за собствените си минали грешки прогнозата е грешала средно с ${miss(b.mae, b.mape)} вместо с ${miss(ind.trendMae, ind.trendMape)}.`
              : `These are links in the data, not proven causes. With them, and a correction for its own past misses, the forecast has missed by ${miss(b.mae, b.mape)} on average instead of ${miss(ind.trendMae, ind.trendMape)}.`}
          </p>
        )}
      </div>
    </details>
  );
}
