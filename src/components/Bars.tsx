"use client";
import { useState } from "react";

export type Mark = { at: number; label: string };

/**
 * A row of thin bars, one per hundredth of the people (or per age), with the reader's
 * own bar picked out in ink. Point at a bar to read it; click or drag to move yourself.
 */
export function Bars({ values, you, onPick, read, marks = [], label, height = 200, dim = "above" }: {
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
}) {
  const [over, setOver] = useState<number | null>(null);
  const n = values.length;
  const max = Math.max(...values);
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
            className={`min-w-0 flex-1 rounded-t-[2px] transition-[background-color] ${i === over ? "duration-0" : "duration-300"} ${i === you ? "bg-ink" : i === over ? "bg-ink-muted" : dim === "above" && you !== null && i > you ? "bg-surface-2" : "bg-mist"}`}
            style={{ height: `${Math.max(1.5, (v / max) * 100).toFixed(2)}%` }}
          />
        ))}
      </div>
      <div className="relative mt-1 h-9 border-t border-line text-xs text-ink-muted" aria-hidden>
        {marks.map((m) => (
          <span key={m.label} className={`absolute top-0 pt-1.5 leading-tight ${m.at < 0.5 ? "border-l pl-1.5" : "border-r pr-1.5 text-right"} border-ink-muted/50`} style={m.at < 0.5 ? { left: `${(m.at * 100).toFixed(2)}%` } : { right: `${((1 - m.at) * 100).toFixed(2)}%` }}>
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}
