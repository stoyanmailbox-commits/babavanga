import type { SeriesWithForecast } from "@/lib/series";
import { ui, type Locale } from "@/lib/i18n";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { ForecastChart } from "./charts/ForecastChart";
import { polarity, toneText } from "./tone";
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

/** The forecast in one quiet line, under the measured figures it supports. */
export function NextYear({ s, lang, prefix = "" }: { s: SeriesWithForecast; lang: Locale; prefix?: string }) {
  const end = s.forecast?.points.at(-1);
  if (!end) return null;
  const n = (v: number) => `${prefix}${fmt(v, lang, s.decimals ?? 0)}`;
  return (
    <p className="t-small flex items-baseline gap-2 text-ink-muted">
      <span className="forecast-dots shrink-0" aria-hidden><i /><i /><i /></span>
      <span>
        {lang === "bg" ? "Прогноза за" : "Forecast for"} {formatPeriod(end.period, lang)}: <b>{n(end.p50)}</b>, {lang === "bg" ? "вероятно между" : "likely between"} {n(end.p10)} {lang === "bg" ? "и" : "and"} {n(end.p90)}
      </span>
    </p>
  );
}

/** Signed change for a series: percentage points for rates, own unit where the value can go below zero. */
export function changeText(s: SeriesWithForecast, years: number, lang: Locale): { v: number; text: string } | null {
  const o = s.observations, last = o.at(-1)!;
  const from = o.find((x) => x.period === `${Number(last.period.slice(0, 4)) - years}${last.period.slice(4)}`);
  if (!from) return null;
  const sign = (v: number, d: number, unit: string) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v), lang, d)}${unit}`;
  if (s.kind === "rate") {
    const v = Number((last.value - from.value).toFixed(1)); // too small to show is no change, not "−0.0"
    return { v, text: sign(v, 1, lang === "bg" ? " п.п." : " pp") };
  }
  if (from.value <= 0 || last.value <= 0) return { v: last.value - from.value, text: sign(last.value - from.value, s.decimals ?? 0, "") };
  const raw = (last.value / from.value - 1) * 100;
  const pct = Math.abs(raw) < 0.05 ? 0 : raw; // shows as 0.0%, so it is no change
  return { v: pct, text: fmtPct(pct, lang, Math.abs(pct) >= 100 ? 0 : 1) };
}

/** Headline numbers for one series: the latest measured value first, then how it has changed. */
export function KeyFigures({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const last = s.observations.at(-1)!;
  const good = polarity(s.id);
  const changes = [
    { years: 1, label: lang === "bg" ? "за 1 година" : "over 1 year" },
    { years: 10, label: lang === "bg" ? "за 10 години" : "over 10 years" },
  ].flatMap(({ years, label }) => {
    const c = changeText(s, years, lang);
    return c ? [{ label, ...c }] : [];
  });
  return (
    <div className="space-y-4">
      <dl className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <dt className="t-small text-ink-muted">{formatPeriod(last.period, lang)}</dt>
          <dd className="text-4xl font-extrabold tracking-tight">{fmt(last.value, lang, s.decimals ?? 0)}</dd>
          <dd className="t-small text-ink-muted">{s.unit[lang]}</dd>
        </div>
        {changes.map((c) => (
          <div key={c.label}>
            <dt className="t-small text-ink-muted">{c.label}</dt>
            <dd className={`text-xl font-extrabold tracking-tight ${toneText(c.v, good)}`}>{c.text}</dd>
            <dd className="t-small">&nbsp;</dd>
          </div>
        ))}
      </dl>
      <NextYear s={s} lang={lang} />
    </div>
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
