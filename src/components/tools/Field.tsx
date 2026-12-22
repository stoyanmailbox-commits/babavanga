"use client";

/** Large money or number input, used by every tool. */
export function Field({ label, value, onChange, prefix }: { label: string; value: string; onChange: (v: string) => void; prefix?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold">{label}</span>
      <span className="field field-strong flex cursor-text items-center rounded-xl px-4">
        {prefix && <span className="text-xl font-extrabold text-ink-muted" aria-hidden>{prefix}</span>}
        <input inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))} className="w-full min-w-0 bg-transparent px-2 py-2 text-2xl font-extrabold tracking-tight outline-none" />
      </span>
    </label>
  );
}
