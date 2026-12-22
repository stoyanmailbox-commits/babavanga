"use client";
import { useMemo } from "react";
import type { Obs, ForecastPoint } from "@/lib/forecast";
import { numberLocale, type Locale } from "@/lib/i18n";
import { axisTip, tipHtml, type TipRow } from "./hover";
import { useEcharts, usePalette } from "./useEcharts";

const MONTHS = {
  bg: ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** Each year as a line across Jan–Dec: the shape of the season, year against year. Click legend to toggle. */
export function YearOverlayChart({ lang, obs, forecast, years, unitScale = 1e6, labels }: {
  lang: Locale;
  obs: Obs[];
  forecast?: ForecastPoint[];
  /** years to draw; the last measured one is emphasised */
  years: number[];
  unitScale?: number;
  labels: { forecast: string };
}) {
  const pal = usePalette();
  const option = useMemo(() => {
    if (!pal) return null;
    const nf = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 2 });
    const byYear = (y: number, src: { period: string; v: number }[]) => {
      const m = new Map(src.filter((x) => x.period.startsWith(`${y}-`)).map((x) => [Number(x.period.slice(5)) - 1, x.v]));
      return Array.from({ length: 12 }, (_, i) => m.get(i) ?? null);
    };
    const hist = obs.map((o) => ({ period: o.period, v: o.value }));
    const lastYear = Number(obs.at(-1)!.period.slice(0, 4));
    const fcYear = forecast?.length ? Number(forecast.at(-1)!.period.slice(0, 4)) : null;
    const older = [pal.mist, pal.s3, pal.s4, pal.s2];
    const series = years.map((y, k) => {
      const emph = y === lastYear;
      return {
        name: String(y),
        type: "line",
        data: byYear(y, hist),
        symbol: "none",
        lineStyle: { width: emph ? 3 : 1.5, color: emph ? pal.ink : older[k % older.length] },
        itemStyle: { color: emph ? pal.ink : older[k % older.length] },
        z: emph ? 5 : 2,
      };
    });
    const fcName = `${fcYear} · ${labels.forecast}`;
    let joinedAt = -1;
    if (forecast?.length && fcYear) {
      // forecast months of the coming year, joined to the last measured month when it is the same year
      const pts = forecast.filter((p) => p.period.startsWith(`${fcYear}-`)).map((p) => ({ period: p.period, v: p.p50 }));
      const joint = hist.filter((x) => x.period.startsWith(`${fcYear}-`)).slice(-1);
      if (joint.length) joinedAt = Number(joint[0].period.slice(5)) - 1;
      series.push({
        name: fcName,
        type: "line",
        data: byYear(fcYear, [...joint, ...pts]),
        symbol: "circle",
        lineStyle: { width: 2.5, color: pal.gold, type: "dotted" } as never,
        itemStyle: { color: pal.gold },
        z: 4,
      } as never);
    }
    return {
      animationDuration: 400,
      grid: { left: 8, right: 8, top: 44, bottom: 24, containLabel: true },
      legend: { top: 0, left: 0, textStyle: { color: pal.inkMuted }, itemWidth: 16, itemHeight: 3, icon: "rect" },
      tooltip: axisTip(pal, "line", (i) =>
        tipHtml(
          MONTHS[lang][i],
          series.flatMap((s): TipRow[] => {
            const v = s.data[i];
            // the forecast line starts on the last measured month: that value is not a forecast
            if (v === null || (s.name === fcName && i === joinedAt)) return [];
            return [{ color: s.itemStyle.color, label: s.name, value: nf.format(v / unitScale) }];
          }),
        ),
      ),
      xAxis: { type: "category", data: MONTHS[lang], boundaryGap: false, axisLine: { lineStyle: { color: pal.line } }, axisTick: { show: false }, axisLabel: { color: pal.inkMuted } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: pal.line } }, axisLabel: { color: pal.inkMuted, formatter: (v: number) => nf.format(v / unitScale) } },
      series,
    };
  }, [pal, obs, forecast, years, unitScale, lang, labels]);
  const ref = useEcharts(option);
  return <div ref={ref} style={{ height: 380 }} className="w-full" />;
}
