"use client";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { fmt } from "@/lib/format";

/** Income per person in each tenth of the population, for a year the reader picks. */
export function DecileBars({ lang, years, rows }: { lang: Locale; years: string[]; rows: { name: string; values: Record<string, number> }[] }) {
  const bg = lang === "bg";
  const [year, setYear] = useState(years.at(-1)!);
  // one scale for all years, so growth is visible when moving the slider
  const max = Math.max(...rows.flatMap((r) => Object.values(r.values)));
  const first = rows[0].values[year], last = rows.at(-1)!.values[year];
  return (
    <div className="space-y-5">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-ink-muted">{bg ? "Година" : "Year"}</span>
        <input type="range" min={0} max={years.length - 1} value={years.indexOf(year)} onChange={(e) => setYear(years[Number(e.target.value)])} className="w-44 accent-[var(--ink)]" />
        <output className="font-bold">{year}</output>
      </label>
      <ol className="space-y-2">
        {rows.map((r, i) => (
          <li key={r.name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm">
            <span className="text-ink-muted">{i === 0 ? (bg ? "най-бедните" : "poorest") : i === rows.length - 1 ? (bg ? "най-богатите" : "richest") : `${i + 1}`}</span>
            <span className="h-4 rounded-full bg-surface-2" aria-hidden>
              <span className="block h-full rounded-full bg-ink transition-[width] motion-reduce:transition-none" style={{ width: `${(r.values[year] / max) * 100}%` }} />
            </span>
            <span className="text-right font-bold tabular-nums">€{fmt(r.values[year], lang)}</span>
          </li>
        ))}
      </ol>
      <p className="measure text-ink-muted" aria-live="polite">
        {bg
          ? `През ${year} г. човек от най-богатата десета е разполагал с ${fmt(last / first, lang, 1)} пъти повече от човек от най-бедната.`
          : `In ${year} a person in the richest tenth had ${fmt(last / first, lang, 1)} times as much as one in the poorest.`}
      </p>
    </div>
  );
}
