import type { Locale } from "@/lib/i18n";
import { outOf100, type Outlook, type Scenario } from "@/lib/outlook";
import { fmt, periodWords } from "@/lib/format";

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

/** What a home worth €100,000 at the latest data would cost after a change of `pct` %, to the nearest thousand. */
export const homeAfter = (pct: number, lang: Locale) => `€${fmt(Math.round(100 + pct) * 1000, lang)}`;

/** Named futures, each with its chance out of 100; the most probable one is marked. Gold, because all of it is forecast. */
export function Scenarios({ lang, o, latest }: { lang: Locale; o: Outlook; /** latest measured value, to show rates as levels */ latest: number }) {
  const bg = lang === "bg";
  const prices = o.measure === "pct";
  const chance = outOf100(o.scenarios);
  /** the bounds in words: a rise or a fall for prices, the rate itself for rates */
  const range = ({ from, to }: Scenario) => {
    const n = (v: number) => (prices ? `${fmt(Math.abs(v), lang)}%` : `${fmt(latest + v, lang, 2)}%`);
    if (!prices) return from === undefined ? `${bg ? "Лихва под" : "A rate below"} ${n(to!)}` : to === undefined ? `${bg ? "Лихва над" : "A rate above"} ${n(from)}` : `${bg ? "Лихва между" : "A rate between"} ${n(from)} ${bg ? "и" : "and"} ${n(to)}`;
    if (from === undefined) return `${bg ? "Спад с над" : "A fall of over"} ${n(to!)}`;
    if (to === undefined) return `${bg ? "Ръст с над" : "A rise of over"} ${n(from)}`;
    return from < 0 ? `${bg ? "Промяна до" : "A change of up to"} ${n(to)} ${bg ? "нагоре или надолу" : "either way"}` : `${bg ? "Ръст между" : "A rise of"} ${n(from)} ${bg ? "и" : "to"} ${n(to)}`;
  };
  const example = (s: Scenario) =>
    prices
      ? bg ? `Жилище за €${fmt(100000, lang)} става около ${homeAfter(s.median, lang)}.` : `A €${fmt(100000, lang)} home becomes about ${homeAfter(s.median, lang)}.`
      : bg ? `Обикновено около ${fmt(latest + s.median, lang, 2)}%.` : `Usually about ${fmt(latest + s.median, lang, 2)}%.`;
  return (
    <div className="scroll-mt-20 space-y-5" data-forecast="">
      <p className="measure text-ink-muted">
        {bg
          ? `Пресметнахме бъдещето хиляди пъти, всеки път малко по-различно. Ето как завършват 100 такива сметки за ${periodWords(o.period, lang)}`
          : `We calculated the future thousands of times, each time a little differently. Here is how 100 of those runs end, for ${periodWords(o.period, lang)}.`}
      </p>
      <ol className="space-y-5">
        {o.scenarios.map((s) => {
          const top = s.id === o.likely;
          return (
            <li key={s.id}>
              <div className="flex items-baseline justify-between gap-4">
                <span className={top ? "font-extrabold" : "font-semibold"}>
                  {TEXT[s.id][lang]}{" "}
                  {top && <span className="whitespace-nowrap text-sm font-bold text-gold-text">{bg ? "най-вероятно" : "most likely"}</span>}
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  <span className={top ? "text-2xl font-extrabold" : "text-lg font-bold"}>{chance[s.id]}</span>
                  <span className="t-small text-ink-muted"> {bg ? "от 100" : "of 100"}</span>
                </span>
              </div>
              <div className="mt-1.5 h-2.5 rounded-full bg-surface-2" aria-hidden>
                <div className={`h-full rounded-full bg-gold ${top ? "" : "opacity-45"}`} style={{ width: `${chance[s.id]}%` }} />
              </div>
              <p className="t-small mt-1 text-ink-muted">
                {range(s)}. {example(s)}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
