"use client";
import { useMemo } from "react";
import { numberLocale, type Locale } from "@/lib/i18n";
import { axisTip, tipHtml } from "./hover";
import { useEcharts, usePalette } from "./useEcharts";

/**
 * One bar per summer season (measured, ink), the record marked, and next
 * season as a gold range with a dot at the likely value.
 */
export function SeasonChart({ lang, history, outlook, from = 2005, shock = [2020, 2021], labels }: {
  lang: Locale;
  history: { year: number; total: number }[];
  outlook: { year: number; p10: number; p50: number; p90: number; record: number; recordYear: number };
  from?: number;
  shock?: [number, number];
  labels: { measured: string; forecast: string; range: string; record: string };
}) {
  const pal = usePalette();
  const option = useMemo(() => {
    if (!pal) return null;
    const h = history.filter((x) => x.year >= from);
    const years = [...h.map((x) => String(x.year)), String(outlook.year)];
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 1 });
    const mln = (v: number) => nf.format(v / 1e6);
    const fcIdx = years.length - 1;
    const barColor = (y: number) => (y >= shock[0] && y <= shock[1] ? pal.mist : y === outlook.recordYear ? pal.ink : pal.s2);
    const blank = (v: number) => [...Array(fcIdx).fill(null), v];
    return {
      animationDuration: 400,
      grid: { left: 8, right: 8, top: 24, bottom: 24, containLabel: true },
      tooltip: axisTip(pal, "shadow", (i) =>
        i < fcIdx
          ? tipHtml(years[i], [{ color: barColor(h[i].year), label: labels.measured, value: mln(h[i].total) }])
          : tipHtml(years[i], [
              { color: pal.gold, label: labels.forecast, value: mln(outlook.p50) },
              { label: labels.range, value: `${mln(outlook.p10)}–${mln(outlook.p90)}`, strong: false },
            ]),
      ),
      xAxis: { type: "category", data: years, axisLine: { lineStyle: { color: pal.line } }, axisTick: { show: false }, axisLabel: { color: pal.inkMuted, hideOverlap: true } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: pal.line } }, axisLabel: { color: pal.inkMuted, formatter: (v: number) => mln(v) } },
      series: [
        {
          name: labels.measured,
          type: "bar",
          stack: "s",
          barCategoryGap: "28%",
          data: [
            ...h.map((x) => ({
              value: x.total,
              itemStyle: { color: barColor(x.year) },
            })),
            { value: outlook.p10, itemStyle: { color: "transparent" } },
          ],
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: pal.ink, type: "dashed", width: 1 },
            label: { formatter: `${labels.record} ${outlook.recordYear}`, color: pal.ink, position: "insideStartTop" },
            data: [{ yAxis: outlook.record }],
          },
        },
        { name: labels.range, type: "bar", stack: "s", data: blank(outlook.p90 - outlook.p10), itemStyle: { color: pal.goldFan, borderColor: pal.gold, borderWidth: 1, borderType: [3, 3], borderRadius: 3 } },
        { name: labels.forecast, type: "line", data: blank(outlook.p50), symbol: "circle", symbolSize: 12, itemStyle: { color: pal.gold }, z: 5 },
      ],
    };
  }, [pal, history, outlook, from, shock, lang, labels]);
  const ref = useEcharts(option);
  return <div data-forecast="" ref={ref} style={{ height: 360 }} className="w-full" />;
}
