"use client";
import { useMemo, useState } from "react";
import type { Forecast, Obs } from "@/lib/forecast";
import { numberLocale, ui, type Locale } from "@/lib/i18n";
import { formatPeriod } from "@/lib/format";
import { axisTip, tipHtml, type TipRow } from "./hover";
import { useEcharts, usePalette } from "./useEcharts";

export type ForecastChartProps = {
  lang: Locale;
  history: Obs[];
  forecast?: Forecast | null;
  unit: string;
  decimals?: number;
  /** show this many most recent periods by default (a switch shows the full history) */
  window?: number;
  height?: number;
  labels: { measured: string; forecast: string; range80: string; range50: string };
  /** another line drawn for comparison, e.g. an official projection (dashed mist) */
  reference?: { name: string; obs: Obs[]; until?: string };
};

/**
 * Measured data as an ink line; the forecast as a quiet gold fan (80% and 50%
 * bands) with a dotted median, which readers can switch off: the measured line leads.
 */
export function ForecastChart({ lang, history, forecast, unit, decimals = 0, window, height = 340, labels, reference }: ForecastChartProps) {
  const pal = usePalette();
  const [full, setFull] = useState(false);
  const [ahead, setAhead] = useState(true);
  const has = !!forecast?.points.length;
  const built = useMemo(() => {
    if (!pal) return null;
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
    const fc = ahead ? (forecast?.points ?? []) : [];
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
    const zoomable = !!window && cats.length > window;
    const startIdx = zoomable ? cats.length - window : 0;
    const shownFrom = full ? 0 : startIdx;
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

    const option = {
      animationDuration: 600,
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
      tooltip: axisTip(pal, "line", (i) => {
        const rows: TipRow[] = [];
        const p = fc[i - lastIdx - 1];
        const u = unit === "%" || unit === "€" ? unit : "";
        const val = (v: number) => (u === "€" ? `€${nf.format(v)}` : `${nf.format(v)}${u}`);
        if (i <= lastIdx) rows.push({ color: pal.ink, label: labels.measured, value: val(history[i].value) });
        else if (p) rows.push({ color: pal.gold, label: labels.forecast, value: val(p.p50) });
        const r = refMap.get(cats[i]);
        if (r !== undefined && reference) rows.push({ color: pal.s2, label: reference.name, value: val(r) });
        if (i > lastIdx && p) {
          rows.push({ label: labels.range50, value: `${nf.format(p.p25)}–${nf.format(p.p75)}`, strong: false });
          rows.push({ label: labels.range80, value: `${nf.format(p.p10)}–${nf.format(p.p90)}`, strong: false });
        }
        return tipHtml(u ? formatPeriod(cats[i], lang) : `${formatPeriod(cats[i], lang)}, ${unit}`, rows);
      }),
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
        minInterval: 10 ** -(decimals ?? 0), // finer steps would print the same label twice
        splitLine: { lineStyle: { color: pal.line } },
        axisLabel: { color: pal.inkMuted, formatter: (v: number) => nf.format(v) },
      },
      // fixed view window, no drag/zoom gestures: the page must scroll freely on phones
      dataZoom: [{ type: "inside", startValue: shownFrom, endValue: cats.length - 1, zoomLock: true, zoomOnMouseWheel: false, moveOnMouseMove: false, moveOnMouseWheel: false, preventDefaultMouseMove: false }],
      series: [
        ...(fc.length
          ? [
              band("p10", "outer", p10, null),
              band("80", "outer", p90d, pal.goldFan),
              band("p25", "inner", p25, null),
              band("50", "inner", p75d, pal.goldFan),
              {
                name: labels.forecast,
                type: "line",
                data: p50,
                // three growing dots, like the logo: at 1/3, 2/3 and the end of the horizon
                symbol: (_: unknown, params: { dataIndex: number }) => (dotSteps.includes(params.dataIndex - lastIdx) ? "circle" : "none"),
                symbolSize: (_: unknown, params: { dataIndex: number }) => 4 + dotSteps.indexOf(params.dataIndex - lastIdx) * 1.5,
                showSymbol: true,
                showAllSymbol: true,
                itemStyle: { color: pal.gold },
                lineStyle: { color: pal.gold, width: 1.5, type: [2, 5] },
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
          symbol: "none",
          itemStyle: { color: pal.ink },
          lineStyle: { color: pal.ink, width: 3 },
          z: 4,
          markLine: fc.length
            ? {
                silent: true,
                symbol: "none",
                lineStyle: { color: pal.inkMuted, type: "dotted", width: 1 },
                label: { show: false },
                data: [{ xAxis: last.period }],
              }
            : { data: [] }, // series are merged, so an empty list is what removes the line
        },
      ],
    };
    const range = zoomable ? { recent: cats[startIdx].slice(0, 4), all: cats[0].slice(0, 4) } : null;
    return { option, range };
  }, [pal, lang, history, forecast, unit, decimals, window, labels, reference, full, ahead]);
  const ref = useEcharts(built?.option ?? null);
  const range = built?.range;
  const since = lang === "bg" ? "от" : "since";
  return (
    <div className="w-full" data-forecast={has ? "" : undefined}>
      {(has || (range && range.recent !== range.all)) && (
        <div className="mb-2 flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs font-semibold">
          {has && (
            <button
              type="button"
              aria-pressed={ahead}
              onClick={() => setAhead((v) => !v)}
              className={`flex items-center gap-2 rounded-full px-2.5 py-1 transition-colors ${ahead ? "text-gold-text" : "text-ink-muted line-through hover:text-ink"}`}
            >
              <span className={`forecast-dots ${ahead ? "" : "opacity-40"}`} aria-hidden><i /><i /><i /></span>
              {ui.forecast[lang]}
            </button>
          )}
          {range && range.recent !== range.all && (
            <div className="flex gap-1" role="group" aria-label={lang === "bg" ? "Период на графиката" : "Chart period"}>
              {([false, true] as const).map((f) => (
                <button
                  key={String(f)}
                  type="button"
                  aria-pressed={full === f}
                  onClick={() => setFull(f)}
                  className={`rounded-full px-2.5 py-1 transition-colors ${full === f ? "bg-surface-2 text-ink" : "text-ink-muted hover:text-ink"}`}
                >
                  {since} {f ? range.all : range.recent}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div ref={ref} style={{ height }} className="w-full" role="img" aria-label={has && ahead ? `${labels.measured} / ${labels.forecast}` : labels.measured} />
    </div>
  );
}
