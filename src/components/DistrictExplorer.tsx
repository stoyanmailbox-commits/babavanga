"use client";
import { useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct } from "@/lib/format";

export type District = { code: string; name: string; values: Record<string, number>; forecast?: number; forecastPeriod?: string };

type Sort = "change" | "size" | "name";

/** All 28 districts: population now and change since a chosen year, sortable. */
export function DistrictExplorer({ lang, districts, years, defaultBase }: { lang: Locale; districts: District[]; years: string[]; defaultBase: string }) {
  const bg = lang === "bg";
  const [base, setBase] = useState(defaultBase);
  const [sort, setSort] = useState<Sort>("change");
  const latest = years.at(-1)!;
  const rows = useMemo(() => {
    const r = districts
      .filter((d) => d.values[base] && d.values[latest])
      .map((d) => ({ ...d, now: d.values[latest], change: (d.values[latest] / d.values[base] - 1) * 100 }));
    return r.sort((a, b) => (sort === "change" ? b.change - a.change : sort === "size" ? b.now - a.now : a.name.localeCompare(b.name, lang)));
  }, [districts, base, latest, sort, lang]);
  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.change)), 1);
  const nationalBase = rows.reduce((s, r) => s + r.values[base], 0);
  const nationalNow = rows.reduce((s, r) => s + r.now, 0);
  const shrinking = rows.filter((r) => r.change < 0).length;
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
          <select value={base} onChange={(e) => setBase(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1.5 font-bold text-ink">
            {years.slice(0, -1).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2" role="group" aria-label={bg ? "Подреди" : "Sort"}>
          {sortBtn("change", bg ? "По промяна" : "By change")}
          {sortBtn("size", bg ? "По големина" : "By size")}
          {sortBtn("name", bg ? "По име" : "By name")}
        </div>
      </div>
      <p className="measure text-ink-muted" aria-live="polite">
        {bg
          ? `От ${base} до ${latest} населението на страната се е променило с ${fmtPct((nationalNow / nationalBase - 1) * 100, lang)}. Намалява в ${shrinking} от ${rows.length} области.`
          : `From ${base} to ${latest} the country's population changed by ${fmtPct((nationalNow / nationalBase - 1) * 100, lang)}. It shrank in ${shrinking} of ${rows.length} districts.`}
      </p>
      <ol className="divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <li key={r.code} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 py-2 sm:grid-cols-[minmax(0,12rem)_6rem_minmax(0,1fr)_5rem]">
            <span className="truncate font-semibold">{r.name}</span>
            <span className="hidden text-right text-sm tabular-nums text-ink-muted sm:block">{fmt(r.now, lang)}</span>
            <span className="relative h-3 rounded-full bg-surface-2" aria-hidden>
              <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted/50" />
              <span
                className={`absolute inset-y-0 rounded-full ${r.change >= 0 ? "bg-ink" : "bg-ink-muted/60"}`}
                style={r.change >= 0 ? { left: "50%", width: `${(r.change / maxAbs) * 50}%` } : { right: "50%", width: `${(-r.change / maxAbs) * 50}%` }}
              />
            </span>
            <span className={`text-right text-sm font-bold tabular-nums ${r.change >= 0 ? "text-ink" : "text-ink-muted"}`}>{fmtPct(r.change, lang)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
