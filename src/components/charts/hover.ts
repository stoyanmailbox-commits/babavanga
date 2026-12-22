import type * as echarts from "echarts/core";
import type { Palette } from "./useEcharts";

/** One feel for every chart: quick to answer, soft to land. */
export const GLIDE_MS = 140;
const GLIDE = `${GLIDE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;

export type TipRow = { color?: string; label: string; value: string; strong?: boolean };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Tooltip body shared by all charts: the period, then name and value in two aligned columns. */
export function tipHtml(head: string, rows: TipRow[]) {
  const body = rows
    .map((r) => {
      const dot = r.color ? `<i style="background:${r.color}"></i>` : "<i></i>";
      return `<span class="chart-tip-label">${dot}${esc(r.label)}</span><span class="${r.strong === false ? "chart-tip-quiet" : "chart-tip-value"}">${esc(r.value)}</span>`;
    })
    .join("");
  return `<div class="chart-tip-head">${esc(head)}</div><div class="chart-tip-rows">${body}</div>`;
}

/**
 * Tooltip options shared by all charts. "line" charts get the gliding crosshair below;
 * "shadow" charts (bars) get a soft column behind the pointer.
 */
export function axisTip(pal: Palette, pointer: "line" | "shadow", formatter: (index: number) => string) {
  return {
    trigger: "axis",
    confine: false, // tipPosition keeps it on screen
    transitionDuration: GLIDE_MS / 1000,
    hideDelay: 60,
    padding: 0,
    borderWidth: 0,
    backgroundColor: pal.surface,
    extraCssText: "border-radius:12px;box-shadow:0 0 0 1px var(--line),0 8px 24px rgb(20 38 60/0.14);",
    className: "chart-tip",
    textStyle: { color: pal.ink, fontFamily: "inherit", fontSize: 13 },
    axisPointer:
      pointer === "line"
        ? { type: "none" }
        : { type: "shadow", shadowStyle: { color: pal.line, opacity: 0.6 }, animation: true, animationDurationUpdate: GLIDE_MS, animationEasingUpdate: "cubicOut" },
    formatter: (ps: { dataIndex: number }[]) => (ps.length ? formatter(ps[0].dataIndex) : ""),
  };
}

type HoverSeries = {
  type: string;
  name?: string;
  data: unknown[];
  z?: number;
  tooltip?: { show?: boolean };
  itemStyle?: { color?: string };
  lineStyle?: { color?: string };
};

/** Beside the hovered period on whichever side has room; on phones, where neither has, just above the plot. */
export function tipPosition(chart: echarts.ECharts) {
  return (point: number[], params: unknown, _dom: unknown, _rect: unknown, size: { contentSize: number[]; viewSize: number[] }) => {
    const first = (Array.isArray(params) ? params[0] : params) as { dataIndex?: number } | undefined;
    const at = first?.dataIndex === undefined ? NaN : Number(chart.convertToPixel({ xAxisIndex: 0 }, first.dataIndex));
    const x = Number.isFinite(at) ? at : point[0];
    const [w, h] = size.contentSize;
    const gap = 14;
    const view = size.viewSize[0];
    if (x + gap + w <= view) return [x + gap, 8];
    if (x - gap - w >= 0) return [x - gap - w, 8];
    return [Math.max(0, Math.min(view - w, x - w / 2)), 12 - h];
  };
}

/**
 * Crosshair for line charts: a hairline and one dot per line that glide from period to
 * period. ECharts redraws its own marks at each period, which reads as jumping.
 */
export function mountCrosshair(chart: echarts.ECharts, root: HTMLElement) {
  const layer = document.createElement("div");
  layer.className = "chart-cross";
  layer.setAttribute("aria-hidden", "true");
  const line = document.createElement("i");
  line.className = "chart-cross-line";
  layer.append(line);
  root.append(layer);

  let series: HoverSeries[] = [];
  let enabled = false;
  let shown = false;
  let current = -1;
  const dots = new Map<number, HTMLElement>();

  const hide = () => {
    shown = false;
    current = -1;
    layer.style.opacity = "0";
  };

  const place = (el: HTMLElement, x: number, y: number, glide: boolean) => {
    el.style.transition = glide ? `transform ${GLIDE}` : "none";
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  const show = (index: number) => {
    if (index === current) return;
    const x = Number(chart.convertToPixel({ xAxisIndex: 0 }, index));
    if (!Number.isFinite(x)) return hide();
    place(line, x, 0, shown);
    const selected = (chart.getOption() as { legend?: { selected?: Record<string, boolean> }[] }).legend?.[0]?.selected;
    series.forEach((s, i) => {
      if (s.type !== "line" || s.tooltip?.show === false) return;
      const v = s.data[index];
      const visible = typeof v === "number" && selected?.[s.name ?? ""] !== false;
      let dot = dots.get(i);
      if (!visible) {
        if (dot) dot.style.opacity = "0";
        return;
      }
      if (!dot) {
        dot = document.createElement("i");
        dot.className = "chart-cross-dot";
        dot.style.opacity = "0";
        layer.append(dot);
        dots.set(i, dot);
      }
      const [px, py] = chart.convertToPixel({ seriesIndex: i }, [index, v]) as number[];
      // the reader may have stretched the values (axes.ts) until this one is out of view
      if (py < parseFloat(line.style.top) - 2 || py > root.clientHeight - parseFloat(line.style.bottom) + 2) {
        dot.style.opacity = "0";
        return;
      }
      // a dot that was hidden appears in place instead of flying in from its old spot
      place(dot, px, py, shown && dot.style.opacity === "1");
      dot.style.background = s.itemStyle?.color ?? s.lineStyle?.color ?? "currentColor";
      dot.style.zIndex = String(s.z ?? 2);
      dot.style.opacity = "1";
    });
    current = index;
    shown = true;
    layer.style.opacity = "1";
  };

  chart.on("updateAxisPointer", (e) => {
    if (!enabled) return;
    const at = (e as { axesInfo?: { value: number }[] }).axesInfo?.[0]?.value;
    if (at === undefined) hide();
    else show(at);
  });
  chart.getZr().on("globalout", hide);

  return {
    hide,
    /** Call after every setOption. */
    update(option: echarts.EChartsCoreOption) {
      hide();
      dots.forEach((d) => d.remove());
      dots.clear();
      series = (option.series ?? []) as HoverSeries[];
      // span the plot only: containLabel puts the axis labels (about 21px) above grid.bottom
      const grid = option.grid as { top?: number; bottom?: number } | undefined;
      line.style.top = `${grid?.top ?? 0}px`;
      line.style.bottom = `${(grid?.bottom ?? 0) + 21}px`;
      enabled = (option.tooltip as { axisPointer?: { type?: string } } | undefined)?.axisPointer?.type === "none";
    },
    dispose: () => layer.remove(),
  };
}

/**
 * A finger never "leaves" a chart the way a mouse does, so after a tap the tooltip would stay.
 * Touching anywhere outside the plot (the page, another chart, an axis) puts it away.
 */
export function mountTapAway(chart: echarts.ECharts, root: HTMLElement) {
  const onDown = (e: PointerEvent) => {
    if (root.contains(e.target as Node)) {
      const box = root.getBoundingClientRect();
      const onAxis = (e.target as Element).closest(".chart-axis");
      if (!onAxis && chart.containPixel({ gridIndex: 0 }, [e.clientX - box.left, e.clientY - box.top])) return;
    }
    chart.dispatchAction({ type: "hideTip" });
    chart.dispatchAction({ type: "updateAxisPointer", currTrigger: "leave" }); // crosshair or column
  };
  document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
  return () => document.removeEventListener("pointerdown", onDown, { capture: true });
}
