/**
 * Colour for a signed change: green when it goes up, muted when it goes down.
 * Coral is reserved for forecast marks (dots and fans), never for direction.
 */
export function toneText(v: number | null | undefined) {
  if (v == null || v === 0) return "text-ink";
  return v > 0 ? "text-good" : "text-ink-muted";
}

export function toneBar(v: number) {
  return v >= 0 ? "bg-good" : "bg-ink-muted/60";
}
