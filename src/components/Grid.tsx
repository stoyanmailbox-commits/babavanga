import type { ReactNode } from "react";

/** A plain table of figures: names on the left, numbers lined up on the right. `strong` rows are tinted; the first number is bold. */
export function Grid({ head, rows, wide }: { head: string[]; rows: { key: string; name: ReactNode; cells: ReactNode[]; strong?: boolean }[]; wide?: boolean }) {
  return (
    <table className={`mt-5 w-full ${wide ? "max-w-4xl" : "max-w-3xl"}`}>
      <thead>
        <tr className="t-small border-b border-line align-bottom text-ink-muted">
          {head.map((h, i) => <th key={h} scope="col" className={`py-2 font-normal ${i ? "pl-3 text-right" : "text-left"}`}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className={`border-b border-line ${r.strong ? "bg-surface-2" : ""}`}>
            <th scope="row" className="py-2 text-left font-semibold">{r.name}</th>
            {r.cells.map((c, i) => <td key={i} className={`py-2 pl-3 text-right tabular-nums ${i ? "" : "font-bold"}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
