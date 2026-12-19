"use client";
import { useMemo } from "react";
import type { Forecast, Obs } from "@/lib/forecast";
import { numberLocale, type Locale } from "@/lib/i18n";
import { formatPeriod } from "@/lib/format";
import { useEcharts, usePalette } from "./useEcharts";

export type ForecastChartProps = {
  lang: Locale;
  history: Obs[];
  forecast?: Forecast | null;
  unit: string;
  decimals?: number;
  /** show this many most recent periods by default (user can zoom out) */
  window?: number;
  height?: number;
  labels: { measured: string; forecast: string; range80: string; range50: string };
  /** another line drawn for comparison, e.g. an official projection (dashed mist) */
  reference?: { name: string; obs: Obs[]; until?: string };
};

/**
 * Measured data as an ink line; the forecast as a coral fan (80% and 50% bands)
 * with a dotted coral median: the logo's "line becomes dots" grammar.
 */
export function ForecastChart({ lang, history, forecast, unit, decimals = 0, window, height = 340, labels, reference }: ForecastChartProps) {
  const pal = usePalette();
  const option = useMemo(() => {
    if (!pal) return null;
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
    const fc = forecast?.points ?? [];
    const ref = reference ? reference.obs.filter((o) => o.period >= history[0].period && (!reference.until || o.period <= reference.until)) : [];
    const cats = [...new Set([...history.map((o) => o.period), ...fc.map((p) => p.period), ...ref.map((o) => o.period)])].sort();
    const refMap = new Map(ref.map((o) => [o.period, o.value]));
    const lastIdx = history.length - 1;
    const last = history[lastIdx];
    const tail = cats.length - history.length - fc.length; // reference-only periods after the forecast
    const pad = (arr: (number | null)[]) => [...Array(lastIdx).fill(null), last.value, ...arr, ...Array(Math.max(0, tail)).fill(null)];
    const hist = [...history.map((o) => o.value), ...Array(cats.length - history.length).fill(null)];
    const p10 = pad(fc.map((p) => p.p10));
    const p90d = pad(fc.map((p) => p.p90 - p.p10)).map((v, i) => (i === lastIdx ? 0 : v));
    const p25 = pad(fc.map((p) => p.p25));
    const p75d = pad(fc.map((p) => p.p75 - p.p25)).map((v, i) => (i === lastIdx ? 0 : v));
    const p50 = pad(fc.map((p) => p.p50));
    const h = fc.length;
    const dotSteps = [...new Set([Math.max(1, Math.round(h / 3)), Math.max(1, Math.round((2 * h) / 3)), h])];
    const start = window && cats.length > window ? Math.round((1 - window / cats.length) * 100) : 0;
    const band = (name: string, stack: string, data: (number | null)[], fill: string | null) => ({
      name,
      type: "line",
      stack,
      data,
      symbol: "none",
      lineStyle: { width: 0 },
      areaStyle: fill ? { color: fill } : { opacity: 0 },
      emphasis: { disabled: true },
      tooltip: { show: false },
      z: 1,
    });

    return {
      animationDuration: 600,
      grid: { left: 8, right: 16, top: 24, bottom: 56, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: pal.surface,
        borderColor: pal.line,
        textStyle: { color: pal.ink, fontFamily: "inherit" },
        axisPointer: { type: "line", lineStyle: { color: pal.inkMuted, type: "dashed" } },
        formatter: (ps: { dataIndex: number }[]) => {
          const i = ps[0].dataIndex;
          const head = `<b>${formatPeriod(cats[i], lang)}</b>`;
          const r = refMap.get(cats[i]);
          const refLine = r !== undefined && reference ? `<br/><span style="color:${pal.s2}">–</span> ${reference.name}: ${nf.format(r)}` : "";
          if (i <= lastIdx) return `${head}<br/>${labels.measured}: <b>${nf.format(history[i].value)}</b> ${unit}${refLine}`;
          const p = fc[i - lastIdx - 1];
          if (!p) return `${head}${refLine}`;
          return `${head}${refLine}<br/><span style="color:${pal.coral}">●</span> ${labels.forecast}: <b>${nf.format(p.p50)}</b> ${unit}<br/>${labels.range50}: ${nf.format(p.p25)}–${nf.format(p.p75)}<br/>${labels.range80}: ${nf.format(p.p10)}–${nf.format(p.p90)}`;
        },
      },
      xAxis: {
        type: "category",
        data: cats,
        boundaryGap: false,
        axisLine: { lineStyle: { color: pal.line } },
        axisTick: { show: false },
        axisLabel: { color: pal.inkMuted, hideOverlap: true, formatter: (v: string) => formatPeriod(v, lang, true) },
      },
      yAxis: {
        type: "value",
        scale: true,
        splitLine: { lineStyle: { color: pal.line } },
        axisLabel: { color: pal.inkMuted, formatter: (v: number) => nf.format(v) },
      },
      dataZoom: [
        { type: "inside", start, end: 100, zoomOnMouseWheel: "shift", moveOnMouseMove: true },
        {
          type: "slider",
          start,
          end: 100,
          height: 22,
          bottom: 8,
          borderColor: pal.line,
          backgroundColor: "transparent",
          fillerColor: "transparent",
          dataBackground: { lineStyle: { color: pal.inkMuted }, areaStyle: { color: pal.line } },
          handleStyle: { color: pal.surface, borderColor: pal.inkMuted },
          textStyle: { color: pal.inkMuted },
          labelFormatter: (_: number, v: string) => formatPeriod(v, lang, true),
        },
      ],
      series: [
        ...(fc.length
          ? [
              band("p10", "outer", p10, null),
              band("80", "outer", p90d, pal.coralFan),
              band("p25", "inner", p25, null),
              band("50", "inner", p75d, pal.coralFan),
              {
                name: labels.forecast,
                type: "line",
                data: p50,
                // three growing dots, like the logo: at 1/3, 2/3 and the end of the horizon
                symbol: (_: unknown, params: { dataIndex: number }) => (dotSteps.includes(params.dataIndex - lastIdx) ? "circle" : "none"),
                symbolSize: (_: unknown, params: { dataIndex: number }) => 6 + dotSteps.indexOf(params.dataIndex - lastIdx) * 3,
                showSymbol: true,
                showAllSymbol: true,
                itemStyle: { color: pal.coral },
                lineStyle: { color: pal.coral, width: 2, type: [2, 5] },
                z: 3,
              },
            ]
          : []),
        ...(reference
          ? [
              {
                name: reference.name,
                type: "line",
                data: cats.map((c) => refMap.get(c) ?? null),
                symbol: "none",
                lineStyle: { color: pal.s2, width: 2, type: "dashed" },
                z: 2,
              },
            ]
          : []),
        {
          name: labels.measured,
          type: "line",
          data: hist,
          symbol: "circle",
          showSymbol: false,
          symbolSize: 7,
          itemStyle: { color: pal.ink },
          lineStyle: { color: pal.ink, width: 2.5 },
          z: 4,
          markLine: fc.length
            ? {
                silent: true,
                symbol: "none",
                lineStyle: { color: pal.inkMuted, type: "dotted", width: 1 },
                label: { show: false },
                data: [{ xAxis: last.period }],
              }
            : undefined,
        },
      ],
    };
  }, [pal, lang, history, forecast, unit, decimals, window, labels, reference]);
  const ref = useEcharts(option);
  return <div ref={ref} style={{ height }} className="w-full" role="img" aria-label={`${labels.measured} / ${labels.forecast}`} />;
}
