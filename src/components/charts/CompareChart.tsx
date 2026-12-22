"use client";
import { useMemo, useState } from "react";
import type { Obs } from "@/lib/forecast";
import { numberLocale, type Locale } from "@/lib/i18n";
import { axisTip, tipHtml } from "./hover";
import { useEcharts, usePalette } from "./useEcharts";

export type CompareLine = { id: string; name: string; obs: Obs[] };

/** Several annual series rebased to 100 in a base year the reader picks. */
export function CompareChart({ lang, lines, years, defaultBase }: { lang: Locale; lines: CompareLine[]; years: string[]; defaultBase: string }) {
  const [base, setBase] = useState(defaultBase);
  const pal = usePalette();
  const rebased = useMemo(
    () =>
      lines.map((l) => {
        const b = l.obs.find((o) => o.period === base);
        return { ...l, obs: b ? l.obs.filter((o) => o.period >= base).map((o) => ({ period: o.period, value: (o.value / b.value) * 100 })) : [] };
      }),
    [lines, base],
  );
  const option = useMemo(() => {
    if (!pal) return null;
    const colors = [pal.ink, pal.s2, pal.s3, pal.s4];
    const cats = years.filter((y) => y >= base);
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 0 });
    return {
      animationDuration: 400,
      grid: { left: 8, right: 64, top: 16, bottom: 24, containLabel: true },
      tooltip: axisTip(pal, "line", (i) =>
        tipHtml(
          cats[i],
          rebased.map((l, k) => {
            const v = l.obs.find((o) => o.period === cats[i])?.value;
            return { color: colors[k % colors.length], label: l.name, value: v === undefined ? "–" : nf.format(v) };
          }),
        ),
      ),
      xAxis: { type: "category", data: cats, boundaryGap: false, axisLine: { lineStyle: { color: pal.line } }, axisTick: { show: false }, axisLabel: { color: pal.inkMuted, hideOverlap: true } },
      yAxis: { type: "value", scale: true, splitLine: { lineStyle: { color: pal.line } }, axisLabel: { color: pal.inkMuted } },
      series: rebased.map((l, i) => {
        const m = new Map(l.obs.map((o) => [o.period, o.value]));
        const data = cats.map((c) => m.get(c) ?? null);
        return {
          name: l.name,
          type: "line",
          data,
          connectNulls: true,
          symbol: "none",
          lineStyle: { width: i === 0 ? 3 : 2, color: colors[i % colors.length] },
          itemStyle: { color: colors[i % colors.length] },
          labelLayout: { moveOverlap: "shiftY" },
          endLabel: { show: true, color: colors[i % colors.length], fontWeight: 700, formatter: (p: { value: number }) => nf.format(p.value) },
        };
      }),
    };
  }, [pal, rebased, years, base, lang]);
  const ref = useEcharts(option);
  const end = (l: (typeof rebased)[number]) => l.obs.at(-1);
  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-ink-muted">{lang === "bg" ? "Сравни спрямо година" : "Compare from year"}</span>
        <input
          type="range"
          min={0}
          max={years.length - 3}
          value={years.indexOf(base)}
          onChange={(e) => setBase(years[Number(e.target.value)])}
          className="w-40 accent-[var(--ink)]"
        />
        <output className="font-bold">{base}</output>
      </label>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {rebased.map((l, i) => (
          <li key={l.id} className="flex items-center gap-2">
            <span className="inline-block h-[3px] w-5 rounded" style={{ background: pal ? [pal.ink, pal.s2, pal.s3, pal.s4][i] : undefined }} />
            {l.name}
            {end(l) && <b>{new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 0, signDisplay: "always" }).format(end(l)!.value - 100)}%</b>}
          </li>
        ))}
      </ul>
      <div ref={ref} style={{ height: 320 }} className="w-full" />
    </div>
  );
}
