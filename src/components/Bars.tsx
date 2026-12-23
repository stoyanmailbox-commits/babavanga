"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { labelRoom, ownRoom, placeBeads } from "@/lib/beads";

/** Another hundred people drawn as a line over the bars. */
export type Line = { id: string; values: number[]; /** the one to read; the rest are drawn thin */ main: boolean; /** picture put on the line when there are many, and its name */ bead?: { icon: React.ReactNode; name: string } };

export type Mark = { at: number; label: string; /** left out on phones, where labels would collide */ wide?: boolean };

/**
 * A row of thin bars, one per hundredth of the people (or per age), with the reader's
 * own bar picked out in ink. Point at a bar to read it; click or drag to move yourself.
 */
export function Bars({ values, you, onPick, read, marks = [], label, height = 200, dim = "above", lines = [], peaks = false, readLine, active = null, onActive, peakWord }: {
  values: number[];
  you: number | null;
  onPick?: (i: number) => void;
  /** text for the bar under the pointer */
  read: (i: number) => string;
  marks?: Mark[];
  label: string;
  height?: number;
  /** which side of the reader is drawn paler */
  dim?: "above" | "none";
  lines?: Line[];
  /** the lines rise and fall instead of only rising, so their label needs a background where a line may cross it */
  peaks?: boolean;
  /** label of a line at a bar */
  readLine?: (id: string, i: number) => React.ReactNode;
  /** the line picked out of many */
  active?: string | null;
  onActive?: (id: string | null) => void;
  /** for lines that rise to the right: word before the value at their end */
  peakWord?: string;
}) {
  const [over, setOver] = useState<number | null>(null);
  const n = values.length;
  const many = lines.some((l) => l.bead);
  // one line is shown to its very top; among many, the richest few run off so that the rest stay apart
  const max = Math.max(...values, ...lines.map((l) => (many ? l.values[Math.floor((n - 1) * (l.main ? 0.88 : 0.6))] : Math.max(...l.values))));
  const main = lines.find((l) => l.id === active) ?? lines.find((l) => l.main);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  /** how high the label over bar `i` sits, in % of the chart: clear of every bar it covers, and of a single line that passes just above them */
  const clear = (i: number) => {
    const p = (i + 0.5) / n, wide = size.w ? ((read(i).length * 8.5) / size.w) * n : 0;
    const top = (v: number[]) => (Math.max(...v.slice(Math.max(0, Math.floor(i - wide * p)), Math.ceil(i + wide * (1 - p)) + 1)) / max) * 100;
    const bars = top(values), line = !many && main ? top(main.values) : 0;
    return line > bars && size.h && ((main!.values[i] / max) * 100 - bars) * size.h < 3400 ? line : bars;
  };
  const youClear = many && you !== null ? clear(you) : 0;
  const bead = size.w < 640 ? 20 : 28;
  const beads = useMemo(() => {
    if (!many) return [];
    const ys = (l: Line) => l.values.map((v) => (1 - v / max) * size.h);
    const first = lines.find((l) => l.main);
    return placeBeads(lines.map((l) => ({ id: l.id, ys: ys(l) })), size.w, size.h, bead, first && you !== null ? [...labelRoom(you, ys(first)[you], n, size.w), ownRoom(you, (1 - youClear / 100) * size.h, n, size.w)] : []);
  }, [many, lines, max, size, bead, you, youClear, n]);
  /** the line under the pointer, if one is close */
  const lineAt = (e: React.PointerEvent<HTMLDivElement>, i: number) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const near = lines.map((l) => ({ id: l.id, d: Math.abs((1 - l.values[i] / max) * size.h - y) })).sort((a, b) => a.d - b.d)[0];
    return near && near.d < 16 ? near.id : null;
  };
  const path = (v: number[]) => v.map((y, i) => `${i ? "L" : "M"}${i + 0.5} ${(100 - (y / max) * 100).toFixed(2)}`).join("");
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
  };
  const shown = over ?? you;
  // shifted back by the same share of its own width, so the label slides from edge to edge and never hangs off
  const side = (i: number) => {
    const p = (((i + 0.5) / n) * 100).toFixed(2);
    return { left: `${p}%`, transform: `translateX(-${p}%)` };
  };
  return (
    <div className="flow-root select-none">
      <div className={`relative ${lines.length ? "mt-9" : "mt-7"}`}>
      <div
        ref={box}
        role="img"
        aria-label={label}
        className={`relative flex items-end gap-px [touch-action:pan-y] sm:gap-[2px] ${onPick ? "cursor-pointer" : ""}`}
        style={{ height: many ? "clamp(27rem, 48vw, 35rem)" : height }}
        onPointerMove={(e) => {
          const i = at(e);
          setOver(i);
          if (many && e.pointerType === "mouse") onActive?.(lineAt(e, i));
          if (onPick && e.buttons === 1) onPick(i);
        }}
        onPointerLeave={(e) => {
          setOver(null);
          if (many && e.pointerType === "mouse") onActive?.(null);
        }}
        onPointerDown={(e) => {
          if (!onPick) return;
          if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId); // keep dragging past the edge
          onPick(at(e));
        }}
      >
        {values.map((v, i) => (
          <span
            key={i}
            className={`min-w-0 flex-1 rounded-t-[2px] [transition:background-color_var(--shade),height_500ms_ease-out] ${i === over ? "[--shade:0ms]" : "[--shade:300ms]"} ${i === you ? "bg-ink" : i === over ? "bg-ink-muted" : dim === "above" && you !== null && i > you ? "bg-surface-2" : "bg-mist"}`}
            style={{ height: `${Math.max(1.5, (v / max) * 100).toFixed(2)}%` }}
          />
        ))}
        {lines.length > 0 && (
          <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-hidden" aria-hidden>
            {[...lines].sort((a, b) => Number(a === main) - Number(b === main) || Number(a.main) - Number(b.main)).map((l) => (
              <path key={l.id} d={path(l.values)} fill="none" vectorEffect="non-scaling-stroke" strokeLinejoin="round" style={{ stroke: l.main || l === main ? "var(--series-2)" : "var(--ink-muted)", opacity: l === main ? 1 : l.main ? 0.55 : active ? 0.18 : 0.4, transition: "d 500ms ease-out, opacity 150ms" }} strokeWidth={l === main ? 3 : l.main ? 2 : 1.25} />
            ))}
          </svg>
        )}
        {shown !== null && (
          <span className={`glide pointer-events-none absolute z-20 whitespace-nowrap text-sm font-bold ${many ? "rounded-full bg-bg px-1.5" : ""} ${over !== null && over !== you ? "text-ink-muted" : ""}`} style={{ ...side(shown), bottom: `calc(${clear(shown).toFixed(2)}% + 6px)` }} aria-hidden>
            {read(shown)}
          </span>
        )}
        {/* the top of the line; at the last bars its own label already says it */}
        {main && readLine && peakWord && (shown === null || shown < n - 3) && (
          <span className="pointer-events-none absolute -top-7 right-0 flex items-center gap-1.5 whitespace-nowrap text-sm font-bold" aria-hidden>
            <span className="font-normal text-ink-muted">{peakWord}</span>
            {readLine(main.id, n - 1)}
            {main.values[n - 1] > max && <span>↑</span>}
          </span>
        )}
        {main && shown !== null && (
          <>
            {main.values[shown] <= max && <span className="glide pointer-events-none absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-bg bg-series-2" style={{ left: `${(((shown + 0.5) / n) * 100).toFixed(2)}%`, bottom: `${((main.values[shown] / max) * 100).toFixed(2)}%` }} aria-hidden />}
            {readLine && (
              <span className={`glide pointer-events-none absolute z-20 whitespace-nowrap px-2 py-0.5 text-sm font-bold ${many || peaks ? "rounded-full bg-bg shadow-[0_0_0_1px_var(--line)]" : ""}`} style={{ left: side(shown).left, /* pay only rises to the right, so the label sits to the left, clear of the line */ transform: `translateX(-${Math.min(100, ((shown + 0.5) / n) * 220).toFixed(1)}%)`, /* never on top of the reader's own label */ bottom: `max(min(calc(${((main.values[shown] / max) * 100).toFixed(2)}% + 12px), calc(100% - 26px)), calc(${clear(shown).toFixed(2)}% + 30px))` }} aria-hidden>
                {readLine(main.id, shown)}
              </span>
            )}
          </>
        )}
      </div>
        {beads.map((b) => {
          const l = lines.find((x) => x.id === b.id)!, on = l === main;
          return (
            // the ranking below lists the same countries for keyboards and screen readers
            <button
              key={b.id}
              type="button"
              tabIndex={-1}
              aria-hidden
              title={l.bead!.name}
              onPointerEnter={(e) => e.pointerType === "mouse" && onActive?.(b.id)}
              onPointerLeave={(e) => e.pointerType === "mouse" && onActive?.(null)}
              onClick={() => onActive?.(active === b.id ? null : b.id)}
              className={`absolute rounded-full bg-bg p-[2px] [transition:left_500ms_ease-out,top_500ms_ease-out,opacity_150ms,scale_150ms] before:absolute before:-inset-1 ${on ? "z-10 scale-125 ring-2 ring-series-2" : active ? "opacity-45" : ""}`}
              style={{ width: bead, height: bead, left: b.x - bead / 2, top: b.y - bead / 2 }}
            >
              {l.bead!.icon}
            </button>
          );
        })}
      </div>
      <div className="relative mt-1 h-9 border-t border-line text-xs text-ink-muted" aria-hidden>
        {marks.map((m) => (
          <span key={m.label} className={`absolute top-0 pt-1.5 leading-tight ${m.wide ? "max-sm:hidden" : ""} ${m.at < 0.5 ? "border-l pl-1.5" : "border-r pr-1.5 text-right"} border-ink-muted/50`} style={m.at < 0.5 ? { left: `${(m.at * 100).toFixed(2)}%` } : { right: `${((1 - m.at) * 100).toFixed(2)}%` }}>
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}
