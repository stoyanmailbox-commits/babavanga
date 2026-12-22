import { getSeries } from "@/lib/data";
import { rolling12 } from "@/lib/cards";
import { fmt, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Section } from "@/lib/topics";

/**
 * Parts of a whole side by side: the latest figure as a bar, an earlier year as a tick
 * on the same bar. Monthly series count as the total of twelve months.
 */
export function MixBars({ bars, lang }: { bars: NonNullable<Section["bars"]>; lang: Locale }) {
  const bg = lang === "bg";
  const load = (id: string) => {
    const s = getSeries(id);
    if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
    const obs = s.freq === "M" ? rolling12(s.observations) : s.observations;
    const then = s.freq === "M" ? `${bars.then}-12` : bars.then;
    return { s, now: obs.at(-1)!, then: obs.find((o) => o.period === then)?.value };
  };
  const rows = bars.series.map(load).sort((a, b) => b.now.value - a.now.value);
  const total = bars.total ? load(bars.total) : null;
  const max = Math.max(...rows.flatMap((r) => [r.now.value, r.then ?? 0]));
  const first = rows[0].s;
  const d = first.decimals ?? 0;
  return (
    <div className="border-t border-line py-10">
      <div className="t-small mb-4 flex flex-wrap gap-x-6 gap-y-1 text-ink-muted">
        <span className="flex items-center gap-2"><i className="block h-2.5 w-5 rounded-full bg-ink" /> {first.freq === "M" ? (bg ? `12 месеца до ${formatPeriod(rows[0].now.period, lang)}` : `12 months to ${formatPeriod(rows[0].now.period, lang)}`) : formatPeriod(rows[0].now.period, lang)}</span>
        <span className="flex items-center gap-2"><i className="block h-3.5 w-0.5 bg-series-2" /> {bars.then}</span>
        <span>{first.unit[lang]}</span>
      </div>
      <ul className="space-y-4">
        {rows.map(({ s, now, then }) => (
          <li key={s.id} className="grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_11rem]">
            <span className="font-semibold leading-snug">{s.title[lang]}</span>
            <span className="relative h-3 rounded-full bg-surface-2 max-sm:row-start-2" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${(now.value / max) * 100}%` }} />
              {then !== undefined && <span className="absolute -inset-y-1 w-0.5 bg-series-2" style={{ left: `calc(${(then / max) * 100}% - 1px)` }} />}
            </span>
            <span className="text-sm tabular-nums sm:text-right">
              <b>{fmt(now.value, lang, d)}</b>
              {total && <b> ({fmt((now.value / total.now.value) * 100, lang)}%)</b>}
              {then !== undefined && <span className="text-ink-muted">, {bg ? "беше" : "was"} {fmt(then, lang, d)}</span>}
            </span>
          </li>
        ))}
      </ul>
      {bars.note && <p className="t-small measure mt-5 text-ink-muted">{bars.note[lang]}</p>}
      <p className="t-small mt-2 text-ink-muted">
        {bg ? "Източник" : "Source"}:{" "}
        <a href={first.source.url} className="underline decoration-line underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
          {first.source.name[lang]}
        </a>{" "}
        ({first.source.dataset}).
      </p>
    </div>
  );
}
