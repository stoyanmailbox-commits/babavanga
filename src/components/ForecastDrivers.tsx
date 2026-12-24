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
  const own = all.filter((s) => s.forecast.indicators?.kind !== "variables");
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
          <h3 className="t-h2">{bg ? "Какво влияе" : "What has an effect"}</h3>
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
              ? "Процентите показват промяната за последната година. Даваме ги за обяснение. Ако някой от тези показатели участва и в самата сметка, пише при прогнозата."
              : "The percentages show the change over the past year. They are here to explain. If one of them is also part of the calculation, the forecast says so."}
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="t-h2">{bg ? "Какво очакваме" : "What we expect"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? "Златното число показва каква промяна очакваме. „Вероятно между“ са границите: в 8 от 10 случая истинското число трябва да излезе между тях."
              : "The gold number shows the change we expect. “Likely between” gives the bounds: in 8 cases out of 10 the true number should come out between them."}
          </p>
          <ul className="divide-y divide-line border-y border-line">
            {all.map((s) => (
              <Basis key={s.id} s={s} lang={lang} />
            ))}
          </ul>
          {own.length > 0 && (
            <p className="t-small measure text-ink-muted">
              {own.length === all.length
                ? bg ? "Тези прогнози продължават досегашния ход на числата. " : "These forecasts continue the way the numbers have moved so far. "
                : bg ? "Където не пише друго, прогнозата продължава досегашния ход на числата. " : "Unless it says otherwise, a forecast continues the way the numbers have moved so far. "}
              {own.some((s) => s.freq !== "A") && (bg ? "Проверихме дали други показатели ги правят по-точни. В миналото не са помагали, затова не ги използваме. " : "We checked whether other statistics make them more accurate. In the past they did not help, so we leave them out. ")}
              {own.some((s) => s.freq === "A") && (bg ? "Когато има само по едно число на година, данните са твърде малко за такава проверка." : "Where there is only one number a year, there is too little data for such a check.")}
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
  const unit = s.unit[lang];
  const amount = (v: number) => `${unit.startsWith("€") ? "€" : ""}${fmt(v, lang, d)}${unit.startsWith("%") ? "%" : ""}`;
  // short units are said once, after the first number; indexes and long descriptions are left to the title
  const word = !/^[€%]|\d/.test(unit) && unit.split(" ").length <= 2 ? ` ${unit}` : "";
  const past = changeText(s, years, lang);
  const points = s.kind === "rate", crossing = s.observations.some((o) => o.value <= 0);
  const pp = bg ? " п.п." : " pp";
  const change = points || crossing ? end.p50 - last.value : (end.p50 / last.value - 1) * 100;
  const next = points || crossing ? `${change > 0 ? "+" : change < 0 ? "−" : ""}${fmt(Math.abs(change), lang, points ? 1 : d)}${points ? pp : ""}` : fmtPct(change, lang);
  const miss = b && (points ? `${fmt(b.mae ?? 0, lang, 1)}${pp}` : crossing ? fmt(b.mae ?? 0, lang, d) : `${fmt(b.mape, lang, 1)}%`);
  const over = bg ? (years === 1 ? "За последната година" : `За последните ${years} години`) : years === 1 ? "Over the past year" : `Over the past ${years} years`;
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
        {past && `${over}: ${past.text}${past.text.endsWith(".") ? "" : "."} `}
        {bg
          ? `Очакваме ${amount(end.p50)}${word} (${formatPeriod(end.period, lang)}), вероятно между ${amount(end.p10)} и ${amount(end.p90)}. `
          : `We expect ${amount(end.p50)}${word} (${formatPeriod(end.period, lang)}), likely between ${amount(end.p10)} and ${amount(end.p90)}. `}
        {miss && (bg ? `В миналото се е разминавала средно с ${miss}` : `In the past it was off by ${miss} on average`) + (miss.endsWith(".") ? "" : ".")}
      </p>
      <IndicatorNote s={s} lang={lang} />
    </li>
  );
}
