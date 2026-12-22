import { getSeries } from "@/lib/data";
import { rolling12 } from "@/lib/cards";
import { fmt, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Section } from "@/lib/topics";
import { PanelPicker } from "./PanelPicker";

type Bars = NonNullable<Section["bars"]>;
type Row = { id: string; name: string; now: number; then?: number };

function load(id: string, thenYear: string) {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  const obs = s.freq === "M" ? rolling12(s.observations) : s.observations;
  const then = s.freq === "M" ? `${thenYear}-12` : thenYear;
  return { s, now: obs.at(-1)!, then: obs.find((o) => o.period === then)?.value };
}

/** A small share that is not nothing reads "<1%", not "0%". */
const share = (v: number, total: number, lang: Locale) => {
  const pct = (v / total) * 100;
  return v > 0 && pct < 0.5 ? "<1%" : `${fmt(pct, lang)}%`;
};

/**
 * Parts of a whole side by side: the latest figure as a bar, an earlier year as a tick
 * on the same bar. Monthly series count as the total of twelve months.
 */
export function MixBars({ bars, lang }: { bars: Bars; lang: Locale }) {
  const bg = lang === "bg";
  const { s: first } = load(bars.series[0], bars.then);
  const { groups } = bars;
  return (
    <div className="border-t border-line py-10">
      {groups ? (
        <PanelPicker
          label={groups.label[lang]}
          panels={[
            { id: "all", label: groups.all[lang], content: <Rows bars={bars} lang={lang} /> },
            ...groups.items.map((g) => ({ id: g.id, label: g.label[lang], content: <Rows bars={bars} lang={lang} group={g.id} /> })),
          ]}
        />
      ) : (
        <Rows bars={bars} lang={lang} />
      )}
      {bars.note && <p className="t-small measure mt-5 text-ink-muted">{bars.note[lang]}</p>}
      <p className="t-small mt-2 text-ink-muted">
        {bg ? "Източник" : "Source"}:{" "}
        <a href={first.source.url} className="underline decoration-line underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
          {first.source.name[lang]}
        </a>{" "}
        ({[...new Set(bars.series.map((id) => getSeries(id)!.source.dataset))].join(", ")}).
      </p>
    </div>
  );
}

function Rows({ bars, lang, group }: { bars: Bars; lang: Locale; group?: string }) {
  const bg = lang === "bg";
  const get = (id: string) => load(group ? `${id}-${group}` : id, bars.then);
  const loaded = bars.series.map(get);
  const { s: first, now: latest } = loaded[0];
  const d = first.decimals ?? 0;
  // names come from the ungrouped series: the picker already says which group it is
  const rows: Row[] = loaded.map((r, i) => ({ id: r.s.id, name: (bars.labels?.[i] ?? getSeries(bars.series[i])!.title)[lang], now: r.now.value, then: r.then }));
  if (!bars.ordered) rows.sort((a, b) => b.now - a.now);
  const total = bars.total ? get(bars.total) : null;
  if (total && bars.rest) {
    const sum = (f: (r: Row) => number | undefined) => rows.reduce((a, r) => a + (f(r) ?? 0), 0);
    rows.push({ id: "rest", name: bars.rest[lang], now: total.now.value - sum((r) => r.now), then: total.then === undefined ? undefined : total.then - sum((r) => r.then) });
  }
  const whole = bars.whole && total ? total : null;
  const max = bars.outOf ? bars.outOf : whole ? Math.max(whole.now.value, whole.then ?? 0) : Math.max(...rows.flatMap((r) => [r.now, r.then ?? 0]));
  if (whole) rows.unshift({ id: "total", name: bg ? "Общо" : "Total", now: whole.now.value, then: whole.then });
  const period = formatPeriod(latest.period, lang);
  return (
    <>
      <div className="t-small mb-4 flex flex-wrap gap-x-6 gap-y-1 text-ink-muted">
        <span className="flex items-center gap-2"><i className="block h-2.5 w-5 rounded-full bg-ink" /> {first.freq === "M" ? (bg ? `12 месеца до ${period}` : `12 months to ${period}`) : period}</span>
        <span className="flex items-center gap-2"><i className="block h-3.5 w-0.5 bg-series-2" /> {bars.then}</span>
        <span>{first.unit[lang]}</span>
      </div>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.id} className="grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_13.5rem]">
            <span className="font-semibold leading-snug">{r.name}</span>
            <span className="relative h-3 rounded-full bg-surface-2 max-sm:row-start-2" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${(r.now / max) * 100}%` }} />
              {r.then !== undefined && <span className="absolute -inset-y-1 w-0.5 bg-series-2" style={{ left: `calc(${(r.then / max) * 100}% - 1px)` }} />}
            </span>
            <span className="text-sm tabular-nums sm:text-right">
              <b>{fmt(r.now, lang, d)}</b>
              {total && r.id !== "total" && <b> ({share(r.now, total.now.value, lang)})</b>}
              {r.then !== undefined && <span className="text-ink-muted">, {bg ? "беше" : "was"} {fmt(r.then, lang, d)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
