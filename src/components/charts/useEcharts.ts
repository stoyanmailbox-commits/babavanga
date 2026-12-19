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
import { SVGRenderer } from "echarts/renderers";

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  MarkAreaComponent,
  DataZoomComponent,
  LegendComponent,
  SVGRenderer,
]);

export type Palette = Record<
  "bg" | "surface" | "ink" | "inkMuted" | "line" | "mist" | "s2" | "s3" | "s4" | "coral" | "coralFan",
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
    coral: v("--coral"),
    coralFan: v("--coral-fan"),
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

/** Mounts an ECharts instance (SVG renderer: crisp on mobile, small) and keeps it sized. */
export function useEcharts(option: echarts.EChartsCoreOption | null) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    chart.current = echarts.init(ref.current, null, { renderer: "svg" });
    const ro = new ResizeObserver(() => chart.current?.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);
  useEffect(() => {
    if (!option || !chart.current) return;
    // keep tooltips inside the chart so they never hang off a phone screen
    const tip = (option as { tooltip?: object }).tooltip;
    chart.current.setOption(tip ? { ...option, tooltip: { confine: true, ...tip } } : option, { notMerge: true });
  }, [option]);
  return ref;
}
