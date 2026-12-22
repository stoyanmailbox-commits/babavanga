import type { SeriesWithForecast } from "@/lib/series";
import type { Locale } from "@/lib/i18n";
import { getSeries } from "@/lib/data";
import { fmt } from "@/lib/format";

/** What other statistics did to this forecast; nothing when they had no say. */
export function IndicatorNote({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const ind = s.forecast?.indicators;
  if (!ind) return null;
  const bg = lang === "bg";
  // Corrections are % of the value, except for series that can go below zero (own unit)
  // and rates, where "% of a %" would mislead: those are shown in percentage points.
  const positive = s.observations.every((o) => o.value > 0);
  const points = !positive || s.kind === "rate";
  const unit = points ? (bg ? " п.п." : " pp") : "%";
  const scale = positive && points ? s.observations.at(-1)!.value / 100 : 1;
  const dec = points ? 2 : 1;
  const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v * scale), lang, dec)}${unit}`;
  const name = (id: string) => (id === "self" ? (bg ? "Собственият темп напоследък" : "Its own recent pace") : id === "bias" ? (bg ? "Обичайната грешка на тренда" : "The trend's usual miss") : (getSeries(id)?.title[lang] ?? id));
  const top = ind.top.filter((t) => Math.abs(t.effect * scale) >= (points ? 0.005 : 0.05)).slice(0, 5);
  const b = s.forecast!.backtest;
  return (
    <details className="measure rounded-xl bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold">
        {ind.kind === "bias"
          ? bg
            ? `Прогнозата е поправена с ${signed(ind.effect)}: трендът обичайно ${ind.effect > 0 ? "подценява" : "надценява"}`
            : `The forecast is adjusted by ${signed(ind.effect)}: the trend usually runs too ${ind.effect > 0 ? "low" : "high"}`
          : bg
          ? `Прогнозата отчита още ${ind.count} показателя: ${signed(ind.effect)} спрямо тренда`
          : `The forecast weighs ${ind.count} other statistics: ${signed(ind.effect)} against the trend`}
      </summary>
      <div className="mt-3 space-y-3">
        {ind.kind === "bias" && (
          <p className="text-sm">
            {bg
              ? `Проверихме и ${ind.count} други показателя (цени, лихви, строителство, заетост, нагласи и др.). Тук те не правят прогнозата по-точна от тази проста поправка, затова не участват.`
              : `We also tested ${ind.count} other statistics (prices, interest rates, construction, jobs, sentiment and more). Here they do not beat this simple adjustment, so they are left out.`}
          </p>
        )}
        {ind.kind === "variables" && top.length > 0 && (
          <dl className="space-y-1 text-sm">
            {top.map((t) => (
              <div key={t.id} className="flex justify-between gap-4">
                <dt>{name(t.id)}</dt>
                <dd className="whitespace-nowrap font-bold tabular-nums">{signed(t.effect)}</dd>
              </div>
            ))}
          </dl>
        )}
        {b && (
          <p className="t-small text-ink-muted">
            {bg
              ? `${ind.kind === "variables" ? "Най-силните влияния в момента. Това са връзки в данните, не доказани причини. " : ""}С поправката типичната грешка в миналото е ${points ? `${fmt(b.mae ?? 0, lang, dec)}${unit}` : `${fmt(b.mape, lang, 1)}%`}, а само по тренда – ${points ? `${fmt(ind.trendMae, lang, dec)}${unit}` : `${fmt(ind.trendMape, lang, 1)}%`}.`
              : `${ind.kind === "variables" ? "The strongest influences right now. These are links in the data, not proven causes. " : ""}With the adjustment the typical past miss is ${points ? `${fmt(b.mae ?? 0, lang, dec)}${unit}` : `${fmt(b.mape, lang, 1)}%`}; on trend alone it was ${points ? `${fmt(ind.trendMae, lang, dec)}${unit}` : `${fmt(ind.trendMape, lang, 1)}%`}.`}
          </p>
        )}
      </div>
    </details>
  );
}
