"use client";
import { useId, useState } from "react";
import { fmt } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { parseTyped } from "@/lib/typed";

type Props = {
  lang: Locale;
  label: string;
  value: number;
  min?: number;
  /** end of the slider */
  max: number;
  /** highest number that can be typed; the slider's end when left out */
  limit?: number;
  step: number;
  decimals?: number;
  onChange: (v: number) => void;
  /** before the number, like € */
  prefix?: string;
  /** after the number, like % or "years" */
  suffix?: string;
  note?: React.ReactNode;
};

/** A slider whose value can also be typed. Typing is exact and may go past the slider's end, up to `limit`. */
export function Slider({ lang, label, value, min = 0, max, limit = max, step, decimals = 0, onChange, prefix, suffix, note }: Props) {
  const id = useId();
  // what is being typed; null when the field is not in use
  const [draft, setDraft] = useState<string | null>(null);
  const plain = () => String(Math.round(value * 10 ** decimals) / 10 ** decimals).replace(".", lang === "bg" ? "," : ".");
  const clamp = (v: number) => Math.min(limit, Math.max(min, v));
  const type = (text: string) => {
    const t = text.replace(/[^\d.,\s]/g, "");
    setDraft(t);
    const n = parseTyped(t, decimals);
    // on the way to a longer number ("3" before "30") the value waits; an emptied field counts as nothing
    if (n === null ? min === 0 : n >= min) onChange(clamp(n ?? 0));
  };
  const leave = () => {
    const n = draft === null ? null : parseTyped(draft, decimals);
    if (n !== null && n < min) onChange(min);
    setDraft(null);
  };
  const nudge = (by: number) => {
    const next = clamp(Number((value + by * step).toFixed(decimals)));
    onChange(next);
    setDraft(String(next).replace(".", lang === "bg" ? "," : "."));
  };
  const at = Math.min(max, Math.max(min, value));
  const text = `${prefix ?? ""}${fmt(value, lang, decimals)}${suffix ? ` ${suffix}` : ""}`;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-sm font-semibold">
          <span className={note ? "mr-2" : ""}>{label}</span>
          {note && <span className="inline-block font-normal text-ink-muted">{note}</span>}
        </label>
        <span className="field flex w-32 shrink-0 cursor-text items-center rounded-lg px-3 text-lg font-bold" onClick={(e) => e.currentTarget.querySelector("input")!.focus()}>
          {prefix && <span className="text-ink-muted" aria-hidden>{prefix}</span>}
          <input
            id={id}
            inputMode={decimals ? "decimal" : "numeric"}
            autoComplete="off"
            value={draft ?? fmt(value, lang, decimals)}
            onFocus={(e) => {
              const el = e.currentTarget;
              setDraft(plain());
              requestAnimationFrame(() => el.select());
            }}
            onChange={(e) => type(e.target.value)}
            onBlur={leave}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              nudge(e.key === "ArrowUp" ? 1 : -1);
            }}
            className="w-full min-w-0 bg-transparent py-1.5 text-right tabular-nums outline-none"
          />
          {suffix && <span className="ml-1.5 shrink-0 text-sm font-semibold text-ink-muted" aria-hidden>{suffix}</span>}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={text}
        min={min}
        max={max}
        step={step}
        value={at}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider"
        style={{ "--fill": `${max > min ? ((at - min) / (max - min)) * 100 : 0}%` } as React.CSSProperties}
      />
    </div>
  );
}
