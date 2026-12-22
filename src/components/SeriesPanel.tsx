import type { SeriesWithForecast } from "@/lib/series";
import { ui, type Locale } from "@/lib/i18n";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { yoy } from "@/lib/stats";
import { ForecastChart } from "./charts/ForecastChart";
import { toneText } from "./tone";
import { IndicatorNote } from "./IndicatorNote";

export function chartLabels(lang: Locale) {
  return { measured: ui.measured[lang], forecast: ui.forecast[lang], range80: ui.range80[lang], range50: ui.range50[lang] };
}

export function SourceLine({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const last = s.observations.at(-1)!;
  return (
    <p className="t-small text-ink-muted">
      {ui.source[lang]}:{" "}
      <a href={s.source.url} className="underline decoration-line underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
        {s.source.name[lang]}
      </a>
      {s.source.dataset ? ` (${s.source.dataset})` : ""}. {lang === "bg" ? "Последен период" : "Latest period"}: {formatPeriod(last.period, lang)}.
    </p>
  );
}

/** Headline numbers for one series: latest, change over a year, forecast in a year. */
export function KeyFigures({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const last = s.observations.at(-1)!;
  const d = s.decimals ?? 0;
  const y = yoy(s);
  const f = s.forecast;
  const end = f?.points.at(-1);
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
      <div>
        <dt className="t-small text-ink-muted">{formatPeriod(last.period, lang)}</dt>
        <dd className="text-2xl font-extrabold tracking-tight">{fmt(last.value, lang, d)}</dd>
        <dd className="t-small text-ink-muted">{s.unit[lang]}</dd>
      </div>
      {y !== null && (
        <div>
          <dt className="t-small text-ink-muted">{lang === "bg" ? "за една година" : "over one year"}</dt>
          <dd className={`text-2xl font-extrabold tracking-tight ${toneText(y)}`}>
            {s.kind === "rate" ? `${y > 0 ? "+" : y < 0 ? "−" : ""}${fmt(Math.abs(y), lang, 1)} ${lang === "bg" ? "п.п." : "pp"}` : fmtPct(y, lang)}
          </dd>
        </div>
      )}
      {f && end && (
        <div className="col-span-2">
          <dt className="t-small flex items-center gap-2 text-coral-text">
            <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
            {ui.forecast[lang]} {formatPeriod(end.period, lang)}
          </dt>
          <dd className="text-2xl font-extrabold tracking-tight">
            {fmt(end.p50, lang, d)}
            <span className="ml-2 text-sm font-semibold text-ink-muted">
              {lang === "bg" ? "вероятно" : "likely"} {fmt(end.p10, lang, d)}–{fmt(end.p90, lang, d)}
            </span>
          </dd>
        </div>
      )}
    </dl>
  );
}

export function SeriesPanel({
  s,
  lang,
  window,
  intro,
  height,
}: {
  s: SeriesWithForecast;
  lang: Locale;
  window?: number;
  intro?: React.ReactNode;
  height?: number;
}) {
  return (
    <article className="grid gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <div className="space-y-5">
        <h3 className="t-h2">{s.title[lang]}</h3>
        {intro && <div className="measure text-ink-muted">{intro}</div>}
        {s.notes && <p className="t-small measure text-ink-muted">{s.notes[lang]}</p>}
        {s.forecast?.ignored?.length ? (
          <p className="t-small measure text-ink-muted">
            {lang === "bg"
              ? `Стойността за ${s.forecast.ignored.map((p) => formatPeriod(p, lang)).join(", ")} се различава многократно от същия период година преди и след това и изглежда грешка в източника. Показана е както е публикувана, но не се използва в прогнозата.`
              : `The value for ${s.forecast.ignored.map((p) => formatPeriod(p, lang)).join(", ")} is several times off the same period a year before and after, and looks like a source error. It is shown as published but not used in the forecast.`}
          </p>
        ) : null}
        <KeyFigures s={s} lang={lang} />
        <IndicatorNote s={s} lang={lang} />
        <SourceLine s={s} lang={lang} />
      </div>
      <div className="min-w-0">
        <ForecastChart
          lang={lang}
          history={s.observations}
          forecast={s.forecast}
          unit={s.unit[lang]}
          decimals={s.decimals}
          window={window}
          height={height}
          labels={chartLabels(lang)}
        />
      </div>
    </article>
  );
}
