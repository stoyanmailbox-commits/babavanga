"use client";

/** A labelled slider with its value beside the label. */
export function Slider({ label, value, min = 0, max, step, onChange, show, note }: { label: string; value: number; min?: number; max: number; step: number; onChange: (v: number) => void; show: string; note?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-semibold">{label}{note && <span className="ml-2 whitespace-nowrap font-normal text-ink-muted">{note}</span>}</span>
        <b className="shrink-0 text-lg tabular-nums">{show}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))} className="h-7 w-full cursor-pointer accent-[var(--ink)]" />
    </label>
  );
}
