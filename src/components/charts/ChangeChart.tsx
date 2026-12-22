"use client";
import { useMemo } from "react";
import type { Obs } from "@/lib/forecast";
import { numberLocale, type Locale } from "@/lib/i18n";
import { axisTip, tipHtml } from "./hover";
import { useEcharts, usePalette } from "./useEcharts";

/** Births (up), deaths (down), net migration, and the resulting total change per year. */
export function ChangeChart({ lang, births, deaths, migration, from = "1990", labels }: {
  lang: Locale;
  births: Obs[];
  deaths: Obs[];
  migration: Obs[];
  from?: string;
  labels: { births: string; deaths: string; migration: string; total: string };
}) {
  const pal = usePalette();
  const option = useMemo(() => {
    if (!pal) return null;
    const b = new Map(births.map((o) => [o.period, o.value]));
    const d = new Map(deaths.map((o) => [o.period, o.value]));
    const m = new Map(migration.map((o) => [o.period, o.value]));
    const years = [...b.keys()].filter((y) => y >= from && d.has(y)).sort();
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 0 });
    const total = years.map((y) => b.get(y)! - d.get(y)! + (m.get(y) ?? 0));
    return {
      animationDuration: 400,
      grid: { left: 8, right: 8, top: 40, bottom: 24, containLabel: true },
      legend: { top: 0, left: 0, textStyle: { color: pal.inkMuted }, itemWidth: 14, itemHeight: 8 },
      tooltip: axisTip(pal, "shadow", (i) => {
        const y = years[i];
        return tipHtml(y, [
          { color: pal.s2, label: labels.births, value: nf.format(b.get(y)!) },
          { color: pal.inkMuted, label: labels.deaths, value: nf.format(-d.get(y)!) },
          { color: pal.s4, label: labels.migration, value: m.has(y) ? nf.format(m.get(y)!) : "–" },
          { color: pal.ink, label: labels.total, value: nf.format(total[i]) },
        ]);
      }),
      xAxis: { type: "category", data: years, axisLine: { lineStyle: { color: pal.line } }, axisTick: { show: false }, axisLabel: { color: pal.inkMuted, hideOverlap: true } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: pal.line } }, axisLabel: { color: pal.inkMuted, formatter: (v: number) => nf.format(v / 1000) + "k" } },
      series: [
        { name: labels.births, type: "bar", stack: "s", data: years.map((y) => b.get(y)), itemStyle: { color: pal.s2 }, barCategoryGap: "25%" },
        { name: labels.deaths, type: "bar", stack: "s", data: years.map((y) => -d.get(y)!), itemStyle: { color: pal.inkMuted } },
        { name: labels.migration, type: "bar", stack: "s", data: years.map((y) => m.get(y) ?? null), itemStyle: { color: pal.s4 } },
        { name: labels.total, type: "line", data: total, symbol: "circle", symbolSize: 5, itemStyle: { color: pal.ink }, lineStyle: { color: pal.ink, width: 2.5 }, z: 5 },
      ],
    };
  }, [pal, births, deaths, migration, from, lang, labels]);
  const ref = useEcharts(option);
  return <div ref={ref} style={{ height: 380 }} className="w-full" />;
}
