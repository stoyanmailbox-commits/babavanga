import type { Obs } from "./forecast";

/** The period one quarter earlier: "2022-Q1" → "2021-Q4". */
export function prevQuarter(p: string): string {
  const [y, q] = [Number(p.slice(0, 4)), Number(p.slice(6))];
  return q === 1 ? `${y - 1}-Q4` : `${y}-Q${q - 1}`;
}

/**
 * Turns "% change on the previous quarter" into an index, scaled so the average
 * of `baseYear` is 100. Starts one quarter before the first change; uses only the
 * latest unbroken run of quarters.
 */
export function chainIndex(changes: Obs[], baseYear: string): Obs[] {
  const sorted = [...changes].sort((a, b) => a.period.localeCompare(b.period));
  let start = 0;
  for (let i = 1; i < sorted.length; i++) if (prevQuarter(sorted[i].period) !== sorted[i - 1].period) start = i;
  const run = sorted.slice(start);
  if (!run.length) return [];
  const out: Obs[] = [{ period: prevQuarter(run[0].period), value: 100 }];
  for (const c of run) out.push({ period: c.period, value: out.at(-1)!.value * (1 + c.value / 100) });
  const base = out.filter((o) => o.period.startsWith(baseYear));
  if (base.length !== 4) return [];
  const mean = base.reduce((a, o) => a + o.value, 0) / 4;
  return out.map((o) => ({ period: o.period, value: (o.value / mean) * 100 }));
}
