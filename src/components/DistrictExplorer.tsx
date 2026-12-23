"use client";
import { useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct } from "@/lib/format";
import { toneBar, toneText } from "./tone";

export type District = { code: string; name: string; values: Record<string, number>; forecast?: number; forecastPeriod?: string };

type Sort = "change" | "size" | "name" | "share";

/** Areas (districts, municipalities): value now and change since a chosen year, sortable and searchable. */
/** Summary sentence; placeholders {base} {latest} {pct} {moved} {n} {m}. {moved} is "расте с 5,2%" or "намалява с 5,2%". */
const DEFAULT_SUMMARY = {
  bg: "От {base} до {latest} населението на страната се е променило с {pct}. Намалява в {n} от {m} области.",
  en: "From {base} to {latest} the country's population changed by {pct}. It shrank in {n} of {m} districts.",
};

export function DistrictExplorer({ lang, districts, years, defaultBase, summary = DEFAULT_SUMMARY, summaryUp, share, searchable = false, initialLimit, national, valuePrefix = "", valueLabel, defaultSort = "change" }: {
  lang: Locale;
  districts: District[];
  years: string[];
  defaultBase: string;
  summary?: { bg: string; en: string };
  /** said instead of `summary` when no area shrank */
  summaryUp?: { bg: string; en: string };
  /** optional second figure per district, e.g. share of foreign visitors (%) in the latest year */
  share?: { label: string; values: Record<string, number>; suffix?: string; decimals?: number };
  /** show a search box (for long lists such as 265 municipalities) */
  searchable?: boolean;
  /** show only this many rows until "show all" */
  initialLimit?: number;
  /** country value per year, for averages (wages); without it rows are summed (people, nights) */
  national?: Record<string, number>;
  /** e.g. "€" */
  valuePrefix?: string;
  /** names the value: adds column headings and shows the value on phones too */
  valueLabel?: string;
  defaultSort?: Sort;
}) {
  const bg = lang === "bg";
  const [base, setBase] = useState(defaultBase);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const shareFmt = (v: number) => `${fmt(v, lang, share?.decimals ?? 0)}${share?.suffix ?? "%"}`;
  const latest = years.at(-1)!;
  const rows = useMemo(() => {
    const r = districts
      .filter((d) => d.values[base] && d.values[latest])
      .map((d) => ({ ...d, now: d.values[latest], change: (d.values[latest] / d.values[base] - 1) * 100 }));
    const sh = (x: District) => share?.values[x.code] ?? -1;
    return r.sort((a, b) =>
      sort === "change" ? b.change - a.change : sort === "size" ? b.now - a.now : sort === "share" ? sh(b) - sh(a) : a.name.localeCompare(b.name, lang),
    );
  }, [districts, base, latest, sort, lang, share]);
  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.change)), 1);
  const nationalBase = national?.[base] ?? rows.reduce((s, r) => s + r.values[base], 0);
  const nationalNow = national?.[latest] ?? rows.reduce((s, r) => s + r.now, 0);
  const shrinking = rows.filter((r) => r.change < 0).length;
  const pct = (nationalNow / nationalBase - 1) * 100, size = fmt(Math.abs(pct), lang, 1);
  const moved = bg ? `${pct < 0 ? "намалява" : "расте"} с ${size}%` : `${pct < 0 ? "fell" : "rose"} by ${size}%`;
  const q = query.trim().toLocaleLowerCase(lang);
  const matched = q ? rows.filter((r) => r.name.toLocaleLowerCase(lang).includes(q)) : rows;
  const shown = initialLimit && !showAll && !q ? matched.slice(0, initialLimit) : matched;
  const cols = share
    ? valueLabel ? "sm:grid-cols-[minmax(0,15rem)_6rem_6rem_minmax(0,1fr)_5rem]" : "sm:grid-cols-[minmax(0,12rem)_6rem_4rem_minmax(0,1fr)_5rem]"
    : valueLabel ? "sm:grid-cols-[minmax(0,15rem)_6rem_minmax(0,1fr)_5rem]" : "sm:grid-cols-[minmax(0,12rem)_6rem_minmax(0,1fr)_5rem]";
  const sortBtn = (k: Sort, label: string) => (
    <button
      type="button"
      onClick={() => setSort(k)}
      aria-pressed={sort === k}
      className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${sort === k ? "bg-ink text-bg" : "border border-line text-ink-muted hover:text-ink"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex items-center gap-3 text-sm">
          <span className="text-ink-muted">{bg ? "Промяна от" : "Change since"}</span>
          <select value={base} onChange={(e) => setBase(e.target.value)} className="field rounded-lg px-2 py-1.5 font-bold">
            {years.slice(0, -1).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label={bg ? "Подреди" : "Sort"}>
          {sortBtn("change", bg ? "По промяна" : "By change")}
          {sortBtn("size", bg ? "По големина" : "By size")}
          {/* a share of the average sorts exactly like the value itself */}
          {share && !national && sortBtn("share", share.label)}
          {sortBtn("name", bg ? "По име" : "By name")}
        </div>
      </div>
      <p className="measure text-ink-muted" aria-live="polite">
        {(shrinking === 0 && summaryUp ? summaryUp : summary)[lang]
          .replace("{base}", base)
          .replace("{latest}", latest)
          .replace("{pct}", fmtPct((nationalNow / nationalBase - 1) * 100, lang))
          .replace("{moved}", moved)
          .replace("{n}", String(shrinking))
          .replace("{m}", String(rows.length))}
      </p>
      {searchable && (
        <label className="block max-w-sm">
          <span className="sr-only">{bg ? "Търсене" : "Search"}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bg ? "Търсене по име…" : "Search by name…"}
            className="field w-full rounded-lg px-3 py-2 placeholder:text-ink-muted"
          />
        </label>
      )}
      {valueLabel && (
        <div aria-hidden className={`hidden items-end gap-3 text-xs text-ink-muted sm:grid ${cols}`}>
          <span />
          <span className="text-right">{valueLabel}</span>
          {share && <span className="text-right">{share.label}</span>}
          <span />
          <span className="text-right">{bg ? `от ${base}` : `since ${base}`}</span>
        </div>
      )}
      <ol className="divide-y divide-line border-y border-line">
        {shown.map((r) => (
          <li
            key={r.code}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:gap-3 sm:py-2 ${cols}`}
          >
            <span className="min-w-0">
              <span className="block font-semibold leading-snug [overflow-wrap:anywhere]">{r.name}</span>
              {valueLabel && <span className="block text-sm tabular-nums text-ink-muted sm:hidden">{valuePrefix}{fmt(r.now, lang)}</span>}
              {share && share.values[r.code] !== undefined && (
                <span className="block text-xs text-ink-muted sm:hidden">
                  {share.label}: {shareFmt(share.values[r.code])}
                </span>
              )}
            </span>
            <span className="hidden text-right text-sm tabular-nums text-ink-muted sm:block">{valuePrefix}{fmt(r.now, lang)}</span>
            {share && (
              <span className="hidden text-right text-sm tabular-nums text-ink-muted sm:block" title={share.label}>
                {share.values[r.code] !== undefined ? shareFmt(share.values[r.code]) : "–"}
              </span>
            )}
            <span className="relative order-last col-span-2 h-2.5 rounded-full bg-surface-2 sm:order-none sm:col-span-1 sm:h-3" aria-hidden>
              <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted/50" />
              <span
                className={`absolute inset-y-0 rounded-full transition-[width] duration-300 ${toneBar(r.change)}`}
                style={r.change >= 0 ? { left: "50%", width: `${(r.change / maxAbs) * 50}%` } : { right: "50%", width: `${(-r.change / maxAbs) * 50}%` }}
              />
            </span>
            <span className={`text-right text-sm font-bold tabular-nums ${toneText(r.change)}`}>{fmtPct(r.change, lang)}</span>
          </li>
        ))}
      </ol>
      {q && !matched.length && <p className="text-ink-muted">{bg ? "Няма съвпадения. Опитайте с друго име." : "No matches. Try another name."}</p>}
      {initialLimit && !q && matched.length > initialLimit && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-2">
          {showAll ? (bg ? "Покажи по-малко" : "Show fewer") : bg ? `Покажи всички ${matched.length}` : `Show all ${matched.length}`}
        </button>
      )}
    </div>
  );
}
