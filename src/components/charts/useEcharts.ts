"use client";
import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  MarkAreaComponent,
  DataZoomComponent,
  LegendComponent,
} from "echarts/components";
import { LabelLayout } from "echarts/features";
import { SVGRenderer } from "echarts/renderers";
import { mountAxes } from "./axes";
import { mountCrosshair, mountTapAway, tipPosition } from "./hover";

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  MarkAreaComponent,
  DataZoomComponent,
  LegendComponent,
  LabelLayout,
  SVGRenderer,
]);

export type Palette = Record<
  "bg" | "surface" | "ink" | "inkMuted" | "line" | "mist" | "s2" | "s3" | "s4" | "gold" | "goldFan",
  string
>;

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    bg: v("--bg"),
    surface: v("--surface"),
    ink: v("--ink"),
    inkMuted: v("--ink-muted"),
    line: v("--line"),
    mist: v("--mist"),
    s2: v("--series-2"),
    s3: v("--series-3"),
    s4: v("--series-4"),
    gold: v("--gold"),
    goldFan: v("--gold-fan"),
  };
}

/** Theme-aware palette from CSS variables; updates when data-theme changes. */
export function usePalette() {
  const [p, setP] = useState<Palette | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read CSS vars once mounted
    setP(readPalette());
    const o = new MutationObserver(() => setP(readPalette()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => o.disconnect();
  }, []);
  return p;
}

type SeriesOption = { id?: string; name?: string; type?: string; emphasis?: object };

/**
 * Mounts an ECharts instance (SVG renderer: crisp on mobile, small), keeps it sized and
 * gives it the shared hover. Series keep their identity between options, so a new
 * filter, year or salary moves the lines instead of drawing the chart again.
 */
export function useEcharts(option: echarts.EChartsCoreOption | null) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const cross = useRef<ReturnType<typeof mountCrosshair> | null>(null);
  const axes = useRef<ReturnType<typeof mountAxes> | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const c = echarts.init(ref.current, null, { renderer: "svg" });
    chart.current = c;
    cross.current = mountCrosshair(c, ref.current);
    axes.current = mountAxes(c, ref.current);
    const ro = new ResizeObserver(() => {
      cross.current?.hide();
      c.resize();
    });
    ro.observe(ref.current);
    const unmountTapAway = mountTapAway(c, ref.current);
    return () => {
      ro.disconnect();
      unmountTapAway();
      cross.current?.dispose();
      cross.current = null;
      axes.current?.dispose();
      axes.current = null;
      c.dispose();
      chart.current = null;
    };
  }, []);
  useEffect(() => {
    const c = chart.current;
    if (!option || !c) return;
    const series = ((option.series ?? []) as SeriesOption[]).map((s, i) => ({
      id: s.name ?? String(i),
      cursor: "default",
      ...s,
      emphasis: { disabled: true }, // the crosshair or column marks the period; lines must not flicker
    }));
    const view = axes.current!.zoom(option);
    c.setOption(
      {
        animation: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        animationDurationUpdate: 300,
        animationEasingUpdate: "cubicOut",
        ...option,
        dataZoom: view.dataZoom,
        yAxis: { ...(option.yAxis as object | undefined), ...view.y },
        series,
        tooltip: { ...(option.tooltip as object | undefined), position: tipPosition(c) },
      },
      { replaceMerge: ["series"] },
    );
    cross.current?.update(option);
    axes.current?.update();
  }, [option]);
  return ref;
}
