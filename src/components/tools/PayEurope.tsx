"use client";
import { fmt } from "@/lib/format";
import { EU, EU_AVERAGE, inPlace, seen, type Country } from "@/lib/europe";
import type { Locale } from "@/lib/i18n";
import { net, shareBelow, valueAt } from "@/lib/pay";
import { Flag } from "../Flag";
import type { PayMode } from "./usePay";

/** a country's code, all of them, or nothing */
export type Picked = string | "ALL" | null;

/** The flags: one tap adds the EU, a country or all of them to the chart, a second tap removes it. */
export function EuropePicker({ lang, countries, picked, onPick, real, onReal }: { lang: Locale; countries: Country[]; picked: Picked; onPick: (p: Picked) => void; real: boolean; onReal: (v: boolean) => void }) {
  const bg = lang === "bg";
  const list = countries.filter((c) => c.code !== EU_AVERAGE).sort((a, b) => EU[a.code][lang].localeCompare(EU[b.code][lang], lang));
  const toggle = (p: string) => onPick(picked === p ? null : p);
  const big = (p: string, icon: React.ReactNode, name: string) => (
    <button type="button" aria-pressed={picked === p} onClick={() => toggle(p)} className={`flex h-11 shrink-0 items-center gap-2.5 rounded-full border pl-2 pr-4 text-sm font-bold transition-colors ${picked === p ? "border-ink bg-ink text-bg" : "border-line hover:border-ink-muted hover:bg-surface-2"}`}>
      {icon}
      {name}
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 className="mr-auto text-lg font-extrabold">{bg ? "Сравнете с Европа" : "Compare with Europe"}</h2>
        {picked && (
          <div className="flex gap-0.5 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Как да сравним парите" : "How to compare the money"}>
            {[false, true].map((r) => (
              <button key={String(r)} type="button" aria-pressed={real === r} onClick={() => onReal(r)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${real === r ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
                {r ? (bg ? "Според цените" : "By what it buys") : bg ? "В евро" : "In euros"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {big(EU_AVERAGE, <Flag code={EU_AVERAGE} />, bg ? "Средно за ЕС" : "EU average")}
        {big("ALL", <span className="flex -space-x-3">{["DE", "RO", "FR"].map((c) => <Flag key={c} code={c} />)}</span>, bg ? "Всички държави" : "All countries")}
      </div>
      {/* one row that scrolls sideways on a phone, wrapped on wider screens */}
      <div className="-mx-5 flex gap-0.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={bg ? "Държава" : "Country"}>
        {list.map(({ code }) => {
          const on = picked === code, name = EU[code][lang];
          return (
            <button
              key={code}
              type="button"
              aria-pressed={on}
              aria-label={name}
              title={name}
              onClick={() => toggle(code)}
              className={`group flex h-10 shrink-0 items-center rounded-full text-sm font-bold transition-colors ${on ? "gap-2 bg-ink pl-1.5 pr-4 text-bg" : "w-10 justify-center hover:bg-surface-2 lg:w-[2.125rem]"}`}
            >
              <Flag code={code} className={`size-7 transition-transform ${on ? "" : "group-hover:scale-115"}`} />
              {on && name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** What the comparison says: the same place in the line there, the reader's own pay there, and the averages. */
export function EuropeResult({ lang, countries, picked, onPick, onPoint, amount, share, average, mode, real }: { lang: Locale; countries: Country[]; picked: string; onPick: (p: Picked) => void; /** a country in the ranking is pointed at: light up its line */ onPoint: (code: string | null) => void; amount: number; /** the reader's place among Bulgarian workers */ share: number; average: number; mode: PayMode; real: boolean }) {
  const bg = lang === "bg";
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const mine = mode === "net" ? net(amount) : amount;
  /** "3,6 пъти повече", "с 20% повече" */
  const against = (ratio: number) => {
    const p = Math.round((ratio - 1) * 100);
    if (Math.abs(p) < 1) return bg ? "колкото у нас" : "the same as here";
    if (ratio >= 1.95) return bg ? `${fmt(ratio, lang, 1)} пъти повече` : `${fmt(ratio, lang, 1)} times as much`;
    return bg ? `с ${Math.abs(p)}% ${p > 0 ? "повече" : "по-малко"}` : `${Math.abs(p)}% ${p > 0 ? "more" : "less"}`;
  };

  if (picked === "ALL") {
    const rows = [
      ...countries.map((c) => ({ code: c.code, v: seen(c, valueAt(c.points, share), mode, real) })),
      { code: "BG", v: mine },
    ].sort((a, b) => b.v - a.v);
    const max = rows[0].v, place = rows.filter((r) => r.code !== EU_AVERAGE).findIndex((r) => r.code === "BG") + 1;
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <p className="t-h2 text-balance" aria-live="polite">
            {bg ? `На вашето място в редицата България е ${place}-а от 27` : `At your place in the line, Bulgaria is number ${place} of 27`}
          </p>
          <p className="measure text-ink-muted">
            {bg
              ? `Колко получава във всяка държава човекът, когото изпреварват толкова хора, колкото изпреварват и вас${real ? ", превърнато в български цени" : ""}. Изберете държава, за да я видите сама на графиката.`
              : `What the person with your place in the line gets in each country${real ? ", converted to Bulgarian prices" : ""}. Pick a country to see it alone on the chart.`}
          </p>
        </div>
        <ol className="gap-x-12 lg:columns-2">
          {rows.map((r) => {
            const here = r.code === "BG", eu = r.code === EU_AVERAGE;
            const inner = (
              <>
                <Flag code={r.code} className="size-6" />
                <span className={`w-28 truncate text-left text-sm ${here || eu ? "font-extrabold" : "font-semibold"}`}>{here ? (bg ? "Вие" : "You") : eu ? (bg ? "Средно за ЕС" : "EU average") : EU[r.code][lang]}</span>
                <span className="h-3 min-w-0 flex-1" aria-hidden>
                  <span className={`block h-full rounded-full transition-[width] duration-500 ${here ? "bg-ink" : eu ? "bg-series-2" : "bg-mist"}`} style={{ width: `${((r.v / max) * 100).toFixed(2)}%` }} />
                </span>
                <b className="w-16 text-right tabular-nums">{eur(r.v)}</b>
              </>
            );
            return (
              <li key={r.code} className="break-inside-avoid">
                {here ? <span className="flex h-9 items-center gap-3 px-2">{inner}</span> : <button type="button" onClick={() => onPick(r.code)} onPointerEnter={(e) => e.pointerType === "mouse" && onPoint(r.code)} onPointerLeave={() => onPoint(null)} onFocus={() => onPoint(r.code)} onBlur={() => onPoint(null)} className="flex h-9 w-full items-center gap-3 rounded-lg px-2 transition-colors hover:bg-surface-2">{inner}</button>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const c = countries.find((x) => x.code === picked)!;
  const there = inPlace(picked, lang);
  const same = seen(c, valueAt(c.points, share), mode, false);
  const avg = seen(c, c.average, mode, false), avgHere = mode === "net" ? net(average) : average;
  const line = c.points.map((p) => ({ ...p, value: seen(c, p.value, mode, false) }));
  const beats = (v: number) => Math.min(99, Math.floor(shareBelow(line, v) * 100));
  const plain = beats(mine), fair = beats(mine / c.worth);
  const cards = [
    {
      title: bg ? `Вашето място в редицата ${there}` : `Your place in the line ${there}`,
      big: eur(same),
      text: bg
        ? `Толкова получава там човекът, който изпреварва колкото вас: ${against(same / mine)}. По тамошните цени е като ${eur(same * c.worth)} у нас, ${against((same * c.worth) / mine)}.`
        : `What the person who is ahead of as many workers as you gets: ${against(same / mine)}. At local prices it is like ${eur(same * c.worth)} here, ${against((same * c.worth) / mine)}.`,
    },
    {
      title: bg ? `С вашите ${eur(mine)} ${there}` : `With your ${eur(mine)} ${there}`,
      big: plain < 1 ? (bg ? "най-долу" : "at the bottom") : bg ? `пред ${plain} от 100` : `ahead of ${plain} in 100`,
      text: bg
        ? `За да живеете както тук, там ви трябват ${eur(mine / c.worth)}. С тях бихте били ${fair < 1 ? "пак най-долу" : `пред ${fair} от сто работещи`}.`
        : `To live as you do here you would need ${eur(mine / c.worth)} there. That would put you ${fair < 1 ? "at the bottom too" : `ahead of ${fair} in a hundred workers`}.`,
    },
    {
      title: bg ? `Средната заплата ${there}` : `The average wage ${there}`,
      big: eur(avg),
      text: bg
        ? `У нас е ${eur(avgHere)}: там е ${against(avg / avgHere)}, а според цените ${against((avg * c.worth) / avgHere)}.`
        : `Here it is ${eur(avgHere)}: there it is ${against(avg / avgHere)}, or ${against((avg * c.worth) / avgHere)} by what it buys.`,
    },
  ];
  return (
    <div className="grid gap-x-10 gap-y-7 md:grid-cols-3" aria-live="polite">
      {cards.map((k) => (
        <div key={k.title} className="space-y-1.5 border-t-2 border-series-2 pt-4">
          <p className="text-sm font-semibold">{k.title}</p>
          <p className="t-figure">{k.big}</p>
          <p className="text-ink-muted">{k.text}</p>
        </div>
      ))}
    </div>
  );
}
