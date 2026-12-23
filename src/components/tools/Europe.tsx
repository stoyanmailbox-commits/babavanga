"use client";
import { isAverage, placeName } from "@/lib/europe";
import type { Locale } from "@/lib/i18n";
import { Flag } from "../Flag";

/** a country's code, all of them, or nothing */
export type Picked = string | "ALL" | null;

/** The flags: one tap adds the EU, a country or all of them to the comparison, a second tap removes it. */
export function EuropePicker({ lang, codes, picked, onPick, title, hint, all = true, children }: { lang: Locale; /** countries to offer, with the average among them */ codes: string[]; picked: Picked; onPick: (p: Picked) => void; title?: string; /** one line under the flags once something is picked */ hint?: string; /** offer all countries at once */ all?: boolean; /** a switch beside the title once something is picked */ children?: React.ReactNode }) {
  const bg = lang === "bg";
  const average = codes.find(isAverage);
  const list = codes.filter((c) => !isAverage(c)).sort((a, b) => placeName(a, lang).localeCompare(placeName(b, lang), lang));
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
        <h2 className="mr-auto text-lg font-extrabold">{title ?? (bg ? "Сравнете с Европа" : "Compare with Europe")}</h2>
        {picked && children}
      </div>
      <div className="flex flex-wrap gap-2">
        {average && big(average, <Flag code={average} />, placeName(average, lang))}
        {all && big("ALL", <span className="flex -space-x-3">{["DE", "EL", "FR"].map((c) => <Flag key={c} code={c} />)}</span>, bg ? "Всички държави" : "All countries")}
      </div>
      {/* one row that scrolls sideways on a phone, wrapped on wider screens */}
      <div className="-mx-5 flex gap-0.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={bg ? "Държава" : "Country"}>
        {list.map((code) => {
          const on = picked === code, name = placeName(code, lang);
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
      {picked && hint && <p className="t-small measure text-ink-muted">{hint}</p>}
    </div>
  );
}

/** Every country and the reader (or Bulgaria) in one list, highest first. Press a country to see it alone. */
export function EuropeRanking({ lang, title, text, rows, mine, me, show, onPick, onPoint }: { lang: Locale; title: string; text: string; rows: { code: string; v: number }[]; /** the reader's or Bulgaria's own value */ mine: number; /** its name; "Вие" if left out */ me?: string; show: (v: number) => string; onPick: (p: Picked) => void; /** a country is pointed at: light up its line */ onPoint?: (code: string | null) => void }) {
  const bg = lang === "bg";
  const all = [...rows, { code: "BG", v: mine }].sort((a, b) => b.v - a.v);
  const max = Math.max(all[0].v, 1e-9);
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <p className="t-h2 text-balance" aria-live="polite">{title}</p>
        <p className="measure text-ink-muted">{text} {bg ? "Натиснете държава, за да видите само нея." : "Press a country to see it alone."}</p>
      </div>
      <ol className="gap-x-12 lg:columns-2">
        {all.map((r) => {
          const own = r.code === "BG", avg = isAverage(r.code);
          const inner = (
            <>
              <Flag code={r.code} className="size-6" />
              <span className={`w-28 truncate text-left text-sm ${own || avg ? "font-extrabold" : "font-semibold"}`}>{own ? me ?? (bg ? "Вие" : "You") : r.code === "EA" ? (bg ? "Еврозоната" : "Euro area") : placeName(r.code, lang)}</span>
              <span className="h-3 min-w-0 flex-1" aria-hidden>
                <span className={`block h-full rounded-full transition-[width] duration-500 ${own ? "bg-ink" : avg ? "bg-series-2" : "bg-mist"}`} style={{ width: `${(Math.max(0, r.v / max) * 100).toFixed(2)}%` }} />
              </span>
              <b className="w-16 text-right tabular-nums">{show(r.v)}</b>
            </>
          );
          return (
            <li key={r.code} className="break-inside-avoid">
              {own ? <span className="flex h-9 items-center gap-3 px-2">{inner}</span> : <button type="button" onClick={() => onPick(r.code)} onPointerEnter={(e) => e.pointerType === "mouse" && onPoint?.(r.code)} onPointerLeave={() => onPoint?.(null)} onFocus={() => onPoint?.(r.code)} onBlur={() => onPoint?.(null)} className="flex h-9 w-full items-center gap-3 rounded-lg px-2 transition-colors hover:bg-surface-2">{inner}</button>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export type Card = { title: string; big: string; text: string };

/** What the comparison with one country says. */
export function EuropeCards({ cards }: { cards: Card[] }) {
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
