import type { Locale } from "@/lib/i18n";
import type { Outlook, Scenario } from "@/lib/outlook";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";

type Text = { bg: string; en: string };
const TEXT: Record<string, Text> = {
  fall: { bg: "Цените падат", en: "Prices fall" },
  still: { bg: "Цените стоят на място", en: "Prices stand still" },
  slower: { bg: "Поскъпват, но по-бавно от миналата година", en: "Prices rise, but slower than last year" },
  pace: { bg: "Поскъпват поне колкото миналата година", en: "Prices rise at least as fast as last year" },
  moderate: { bg: "Поскъпват умерено", en: "Prices rise moderately" },
  strong: { bg: "Поскъпват силно", en: "Prices rise strongly" },
  lower: { bg: "Лихвите падат", en: "Rates fall" },
  same: { bg: "Лихвите остават почти същите", en: "Rates stay about the same" },
  higher: { bg: "Лихвите се повишават", en: "Rates rise" },
  sharp: { bg: "Лихвите се повишават рязко", en: "Rates rise sharply" },
};

/** Named futures with their probabilities; the most probable one is marked. Gold, because all of it is forecast. */
export function Scenarios({ lang, o, latest }: { lang: Locale; o: Outlook; /** latest measured value, to show rates as levels */ latest: number }) {
  const bg = lang === "bg";
  const pct = o.measure === "pct";
  const n = (v: number) => (pct ? fmtPct(v, lang, 0) : `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v), lang, 2)}`);
  const unit = pct ? "" : bg ? " п.п." : " pp";
  const range = (s: Scenario) =>
    s.from === undefined ? `${bg ? "под" : "below"} ${n(s.to!)}${unit}` : s.to === undefined ? `${bg ? "над" : "above"} ${n(s.from)}${unit}` : `${bg ? "от" : "from"} ${n(s.from)} ${bg ? "до" : "to"} ${n(s.to)}${unit}`;
  const typical = (s: Scenario) => (pct ? n(s.median) : `${fmt(latest + s.median, lang, 2)}%`);
  const max = Math.max(...o.scenarios.map((s) => s.p));
  return (
    <div className="scroll-mt-20 space-y-4" data-forecast="">
      <p className="t-small text-ink-muted">{bg ? `Промяна до ${formatPeriod(o.period, lang)} спрямо последните данни` : `Change by ${formatPeriod(o.period, lang)} from the latest data`}</p>
      <ol className="space-y-5">
        {o.scenarios.map((s) => {
          const top = s.id === o.likely;
          return (
            <li key={s.id}>
              <div className="flex items-baseline justify-between gap-4">
                <span className={top ? "font-extrabold" : "font-semibold"}>
                  {TEXT[s.id][lang]}{" "}
                  {top && <span className="ml-1 whitespace-nowrap text-sm font-bold text-gold-text">{bg ? "най-вероятно" : "most likely"}</span>}
                </span>
                <span className={`tabular-nums ${top ? "text-2xl font-extrabold" : "text-lg font-bold"}`}>{fmt(s.p * 100, lang)}%</span>
              </div>
              <div className="mt-1.5 h-2.5 rounded-full bg-surface-2" aria-hidden>
                <div className={`h-full rounded-full bg-gold ${top ? "" : "opacity-45"}`} style={{ width: `${(s.p / max) * 100}%` }} />
              </div>
              <p className="t-small mt-1 text-ink-muted">
                {range(s)}; {bg ? "типично" : "typically"} {typical(s)}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
