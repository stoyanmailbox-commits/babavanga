"use client";
import { useState } from "react";

/** Another hundred people drawn as a line over the bars. */
export type Line = { id: string; values: number[]; /** the one to read; the rest are drawn thin */ main: boolean };

export type Mark = { at: number; label: string; /** left out on phones, where labels would collide */ wide?: boolean };

/**
 * A row of thin bars, one per hundredth of the people (or per age), with the reader's
 * own bar picked out in ink. Point at a bar to read it; click or drag to move yourself.
 */
export function Bars({ values, you, onPick, read, marks = [], label, height = 200, dim = "above", lines = [], readLine }: {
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
  /** label of the main line at a bar */
  readLine?: (i: number) => React.ReactNode;
}) {
  const [over, setOver] = useState<number | null>(null);
  const n = values.length;
  // a richer line sets the scale, but not with its few highest paid: it runs off the top instead of flattening the bars
  const max = Math.max(...values, ...lines.map((l) => l.values[Math.floor((n - 1) * (l.main ? 0.88 : 0.6))]));
  const main = lines.find((l) => l.main);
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
    <div className="select-none">
      <div className="relative h-6 text-sm font-bold" aria-hidden>
        {shown !== null && (
          <span className={`glide absolute whitespace-nowrap ${over !== null && over !== you ? "text-ink-muted" : ""}`} style={side(shown)}>
            {read(shown)}
          </span>
        )}
      </div>
      <div
        role="img"
        aria-label={label}
        className={`relative flex items-end gap-px [touch-action:pan-y] sm:gap-[2px] ${onPick ? "cursor-pointer" : ""}`}
        style={{ height }}
        onPointerMove={(e) => {
          const i = at(e);
          setOver(i);
          if (onPick && e.buttons === 1) onPick(i);
        }}
        onPointerLeave={() => setOver(null)}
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
            {[...lines].sort((a, b) => Number(a.main) - Number(b.main)).map((l) => (
              <path key={l.id} d={path(l.values)} fill="none" vectorEffect="non-scaling-stroke" strokeLinejoin="round" style={{ stroke: l.main ? "var(--series-2)" : "var(--ink-muted)", opacity: l.main ? 1 : 0.3, transition: "d 500ms ease-out" }} strokeWidth={l.main ? 3 : 1} />
            ))}
          </svg>
        )}
        {main && shown !== null && (
          <>
            {main.values[shown] <= max && <span className="glide pointer-events-none absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-bg bg-series-2" style={{ left: `${(((shown + 0.5) / n) * 100).toFixed(2)}%`, bottom: `${((main.values[shown] / max) * 100).toFixed(2)}%` }} aria-hidden />}
            {readLine && (
              <span className="glide pointer-events-none absolute whitespace-nowrap px-2 py-0.5 text-sm font-bold" style={{ left: side(shown).left, /* pay only rises to the right, so the label sits to the left, clear of the line */ transform: `translateX(-${Math.min(100, ((shown + 0.5) / n) * 220).toFixed(1)}%)`, bottom: `min(calc(${((main.values[shown] / max) * 100).toFixed(2)}% + 12px), calc(100% - 26px))` }} aria-hidden>
                {readLine(shown)}
              </span>
            )}
          </>
        )}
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
