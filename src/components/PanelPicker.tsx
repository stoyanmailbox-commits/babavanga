"use client";
import { useState, type ReactNode } from "react";

/** Buttons that switch between panels rendered on the server; the first one shows by default. */
export function PanelPicker({ label, panels }: { label: string; panels: { id: string; label: string; content: ReactNode }[] }) {
  const [picked, setPicked] = useState(panels[0].id);
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-1" role="group" aria-label={label}>
        {panels.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === picked}
            onClick={() => setPicked(p.id)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${p.id === picked ? "bg-ink text-bg" : "border border-line text-ink-muted hover:text-ink"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {panels.map((p) => (
        <div key={p.id} hidden={p.id !== picked}>{p.content}</div>
      ))}
    </>
  );
}
