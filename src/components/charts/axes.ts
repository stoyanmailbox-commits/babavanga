import type * as echarts from "echarts/core";

type Rect = { x: number; y: number; width: number; height: number };
type Zoom = { startValue?: number; endValue?: number };
type Option = { xAxis?: { data?: unknown[] }; dataZoom?: Zoom[]; series?: { type?: string }[] };

const MIN_PERIODS = 4;
const TEXT = {
  bg: { x: "Издърпайте, за да разтегнете или свиете времето", y: "Издърпайте, за да разтегнете или свиете стойностите", reset: "Върни" },
  en: { x: "Pull to stretch or squeeze time", y: "Pull to stretch or squeeze the values", reset: "Reset" },
};

/**
 * Pullable axes: drag the time axis sideways to see fewer or more periods, drag the value
 * axis up or down to make the line taller or flatter. Only the axes take the gesture, so a
 * swipe over the chart itself still scrolls the page. Arrow keys do the same.
 */
export function mountAxes(chart: echarts.ECharts, root: HTMLElement) {
  const text = TEXT[document.documentElement.lang === "en" ? "en" : "bg"];
  const make = (axis: "x" | "y") => {
    const el = document.createElement("div");
    el.className = `chart-axis chart-axis-${axis}`;
    el.tabIndex = 0;
    el.setAttribute("role", "slider");
    el.setAttribute("aria-orientation", axis === "x" ? "horizontal" : "vertical");
    el.setAttribute("aria-label", text[axis]);
    el.title = text[axis];
    el.append(document.createElement("i"));
    root.append(el);
    return el;
  };
  const xEl = make("x"), yEl = make("y");
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "chart-axis-reset";
  reset.textContent = text.reset;
  reset.hidden = true;
  root.append(reset);

  let count = 0; // periods on the time axis
  let key = "";
  let home: [number, number] = [0, 0]; // the periods the chart opens with
  let span: [number, number] = [0, 0]; // the periods shown now
  let range: [number, number] | null = null; // values shown, once the reader has set them
  let bars = false;

  // ECharts has no public call for the plot rectangle or an axis extent
  const model = () => (chart as unknown as { getModel(): { getComponent(n: string): { coordinateSystem: { getRect(): Rect }; axis: { scale: { getExtent(): [number, number] } } } | undefined } }).getModel();
  const plot = () => model()?.getComponent("grid")?.coordinateSystem?.getRect();
  const extent = (): [number, number] => [...model().getComponent("yAxis")!.axis.scale.getExtent()] as [number, number];

  const layout = () => {
    const r = plot();
    if (!r) return;
    Object.assign(xEl.style, { left: `${r.x}px`, width: `${r.width}px`, top: `${r.y + r.height - 6}px` });
    Object.assign(yEl.style, { top: `${r.y}px`, height: `${r.height}px`, width: `${r.x + 6}px` });
  };
  const sync = () => {
    reset.hidden = !range && span[0] === home[0] && span[1] === home[1];
    xEl.setAttribute("aria-valuemin", String(MIN_PERIODS));
    xEl.setAttribute("aria-valuemax", String(count));
    xEl.setAttribute("aria-valuenow", String(span[1] - span[0] + 1));
    yEl.setAttribute("aria-valuenow", String(range ? Math.round(range[1]) : 0));
  };
  const showSpan = (periods: number) => {
    const n = Math.round(Math.max(Math.min(MIN_PERIODS, count), Math.min(count, periods)));
    const next: [number, number] = [count - n, count - 1];
    if (next[0] === span[0] && next[1] === span[1]) return;
    span = next;
    // few periods move in visible steps, so let them glide; many are smooth as they are
    chart.dispatchAction({ type: "dataZoom", dataZoomIndex: 0, startValue: next[0], endValue: next[1], animation: { duration: n < 60 ? 140 : 0, easing: "cubicOut" } });
    sync();
  };
  const showRange = (next: [number, number] | null, duration = 0) => {
    range = next;
    chart.setOption({
      animationDurationUpdate: duration,
      yAxis: { min: next ? next[0] : null, max: next ? next[1] : null, axisLabel: { showMinLabel: next ? false : null, showMaxLabel: next ? false : null } },
    });
    sync();
  };
  /** Bars grow from zero, so zero stays put; lines open up around the middle. */
  const scaled = ([lo, hi]: [number, number], factor: number): [number, number] => {
    const pivot = bars && lo <= 0 ? 0 : (lo + hi) / 2;
    return [pivot + (lo - pivot) * factor, pivot + (hi - pivot) * factor];
  };
  const clampFactor = (f: number, now: [number, number], natural: number) => Math.max((natural / 12) / (now[1] - now[0]), Math.min((natural * 6) / (now[1] - now[0]), f));
  let natural = 0; // height of the value range before the reader touched it

  const drag = (el: HTMLElement, start: () => (dx: number, dy: number, x0: number) => void) =>
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      const x0 = e.clientX, y0 = e.clientY;
      const at = x0 - root.getBoundingClientRect().left;
      const move = start();
      let frame = 0;
      let last = e;
      el.setPointerCapture(e.pointerId);
      el.dataset.pulling = "";
      const onMove = (m: PointerEvent) => {
        last = m;
        frame ||= requestAnimationFrame(() => {
          frame = 0;
          move(last.clientX - x0, last.clientY - y0, at);
        });
      };
      const end = () => {
        cancelAnimationFrame(frame);
        if (last !== e) move(last.clientX - x0, last.clientY - y0, at);
        delete el.dataset.pulling;
        el.removeEventListener("pointermove", onMove);
        for (const t of ["pointerup", "pointercancel"] as const) el.removeEventListener(t, end);
      };
      el.addEventListener("pointermove", onMove);
      for (const t of ["pointerup", "pointercancel"] as const) el.addEventListener(t, end);
    });

  drag(xEl, () => {
    const from = span[1] - span[0] + 1;
    const r = plot()!;
    const right = r.x + r.width + 40; // the latest period is the fixed end; 40px keeps its neighbourhood calm
    return (dx, _dy, at) => showSpan((from * Math.max(20, right - at)) / Math.max(20, right - at - dx));
  });
  drag(yEl, () => {
    const from = range ?? extent();
    if (!range) natural = from[1] - from[0];
    return (_dx, dy) => {
      if (Math.abs(dy) > 2 || range) showRange(scaled(from, clampFactor(Math.exp(dy / 160), from, natural)));
    };
  });
  const home_ = () => {
    showSpan(home[1] - home[0] + 1);
    showRange(null, 200);
  };
  xEl.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: 1 / 1.2, ArrowRight: 1.2, ArrowDown: 1.2, ArrowUp: 1 / 1.2 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = span[1] - span[0] + 1;
    showSpan(step > 1 ? Math.max(n + 1, n * step) : Math.min(n - 1, n * step));
  });
  yEl.addEventListener("keydown", (e) => {
    const step = { ArrowUp: 1 / 1.2, ArrowDown: 1.2 }[e.key];
    if (!step) return;
    e.preventDefault();
    const from = range ?? extent();
    if (!range) natural = from[1] - from[0];
    showRange(scaled(from, clampFactor(step, from, natural)), 140);
  });
  for (const el of [xEl, yEl]) el.addEventListener("dblclick", home_);
  reset.addEventListener("click", home_);
  chart.on("finished", layout);

  return {
    /** The option every chart gets: a fixed view window, moved only from the axis. */
    zoom(raw: echarts.EChartsCoreOption) {
      const option = raw as Option;
      const n = option.xAxis?.data?.length ?? 0;
      const z = option.dataZoom?.[0];
      const start = z?.startValue ?? 0;
      const next = `${n}:${start}:${option.xAxis?.data?.[0]}`;
      if (next !== key) {
        // other periods or another view chosen: start afresh
        key = next;
        count = n;
        home = span = [start, n - 1];
        range = null;
      }
      bars = !!option.series?.some((s) => s.type === "bar");
      return {
        dataZoom: [{ type: "inside", startValue: span[0], endValue: span[1], zoomLock: true, zoomOnMouseWheel: false, moveOnMouseMove: false, moveOnMouseWheel: false, preventDefaultMouseMove: false }],
        y: { min: range?.[0] ?? null, max: range?.[1] ?? null },
      };
    },
    /** Call after every setOption. */
    update() {
      layout();
      sync();
    },
    dispose() {
      for (const el of [xEl, yEl, reset]) el.remove();
    },
  };
}
