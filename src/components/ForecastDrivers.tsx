import Link from "next/link";
import { getSeries } from "@/lib/data";
import { FORCES } from "@/lib/forces";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { SeriesWithForecast } from "@/lib/series";
import { IndicatorNote } from "./IndicatorNote";
import { changeText } from "./SeriesPanel";
import { polarity, toneText } from "./tone";

type Forecasted = SeriesWithForecast & { forecast: NonNullable<SeriesWithForecast["forecast"]> };

/** What drives the forecasts of a topic: the forces behind it, and for each forecast what it rests on. */
export function ForecastDrivers({ lang, slug, ids }: { lang: Locale; slug: string; ids: string[] }) {
  const bg = lang === "bg";
  const f = FORCES[slug];
  if (!f) throw new Error(`no forces text for topic ${slug}: add it to src/lib/forces.ts`);
  const all = [...new Set(ids)].flatMap((id) => {
    const s = getSeries(id);
    return s?.forecast ? [s as Forecasted] : [];
  });
  const own = all.filter((s) => !s.forecast.indicators);
  const forces = f.forces.flatMap(({ id, why }) => {
    const s = getSeries(id);
    const c = s && changeText(s, 1, lang);
    return s && c ? [{ s, c, why }] : [];
  });
  return (
    <section id="drivers" className="pt-10">
      <h2 className="t-h1">{bg ? "Какво движи прогнозата" : "What drives the forecast"}</h2>
      <p className="measure mt-3 pb-4 text-lg text-ink-muted">{f.lead[lang]}</p>
      <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
        <div className="space-y-4">
          <h3 className="t-h2">{bg ? "Силите зад числата" : "The forces behind the numbers"}</h3>
          <ul className="divide-y divide-line border-y border-line">
            {forces.map(({ s, c, why }) => (
              <li key={s.id} className="py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-bold">{s.title[lang]}</span>
                  <span className={`whitespace-nowrap text-lg font-extrabold ${toneText(c.v, polarity(s.id))}`}>{c.text}</span>
                </div>
                <p className="t-small mt-1 text-ink-muted">
                  {why[lang]} ({formatPeriod(s.observations.at(-1)!.period, lang)})
                </p>
              </li>
            ))}
          </ul>
          <p className="t-small measure text-ink-muted">
            {bg
              ? "Измерена промяна за последната година. Това е обяснение, не част от сметката: кои показатели наистина участват, пише при самите прогнози."
              : "Measured change over the past year. This is explanation, not part of the calculation: the forecasts themselves say which statistics really take part."}
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="t-h2">{bg ? "На какво стъпва всяка прогноза" : "What each forecast rests on"}</h3>
          <ul className="divide-y divide-line border-y border-line">
            {all.map((s) => (
              <Basis key={s.id} s={s} lang={lang} />
            ))}
          </ul>
          {own.length > 0 && (
            <p className="t-small measure text-ink-muted">
              {own.length === all.length
                ? bg ? "Стъпват само на собствения си път. " : "These rest on their own path only. "
                : bg ? "Прогнозите без бележка за други показатели стъпват само на собствения си път. " : "Forecasts without a note on other statistics rest on their own path only. "}
              {own.some((s) => s.freq !== "A") && (bg ? "Другите показатели не са ги правили по-точни в миналото, затова не участват. " : "Other statistics did not make them more accurate in the past, so they are left out. ")}
              {own.some((s) => s.freq === "A") && (bg ? "Годишните данни са твърде малко, за да се провери влиянието на други показатели." : "Yearly data are too few to test the pull of other statistics.")}
            </p>
          )}
          {f.without && <p className="t-small measure text-ink-muted">{f.without[lang]}</p>}
          <p className="t-small text-ink-muted">
            <Link href={`/${lang}/methodology/`} className="underline underline-offset-2">
              {bg ? "Как работят моделите и колко са точни" : "How the models work and how accurate they are"}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function Basis({ s, lang }: { s: Forecasted; lang: Locale }) {
  const bg = lang === "bg";
  const years = s.forecastYears ?? 1;
  const last = s.observations.at(-1)!;
  const end = s.forecast.points.at(-1)!;
  const b = s.forecast.backtest;
  const d = s.decimals ?? 0;
  const past = changeText(s, years, lang);
  const points = s.kind === "rate", crossing = s.observations.some((o) => o.value <= 0);
  const pp = bg ? " п.п." : " pp";
  const change = points || crossing ? end.p50 - last.value : (end.p50 / last.value - 1) * 100;
  const next = points || crossing ? `${change > 0 ? "+" : change < 0 ? "−" : ""}${fmt(Math.abs(change), lang, points ? 1 : d)}${points ? pp : ""}` : fmtPct(change, lang);
  const miss = b && (points ? `${fmt(b.mae ?? 0, lang, 1)}${pp}` : crossing ? fmt(b.mae ?? 0, lang, d) : `${fmt(b.mape, lang, 1)}%`);
  const over = bg ? (years === 1 ? "за година" : `за ${years} години`) : years === 1 ? "in a year" : `in ${years} years`;
  return (
    <li className="space-y-2 py-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-bold">{s.title[lang]}</span>
        <span className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-lg font-extrabold text-gold-text">
          <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
          {next}
        </span>
      </div>
      <p className="t-small text-ink-muted">
        {past && (bg ? `Досега ${past.text} ${over}. ` : `So far ${past.text} ${over}. `)}
        {bg
          ? `Очакваме ${fmt(end.p50, lang, d)} (${formatPeriod(end.period, lang)}), вероятно между ${fmt(end.p10, lang, d)} и ${fmt(end.p90, lang, d)}. `
          : `We expect ${fmt(end.p50, lang, d)} (${formatPeriod(end.period, lang)}), likely between ${fmt(end.p10, lang, d)} and ${fmt(end.p90, lang, d)}. `}
        {miss && (bg ? `Типична грешка в миналото: ±${miss}` : `Typical past miss: ±${miss}`) + (miss.endsWith(".") ? "" : ".")}
      </p>
      {s.forecast.indicators && <IndicatorNote s={s} lang={lang} />}
    </li>
  );
}
