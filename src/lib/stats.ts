import type { Obs } from "./forecast";
import type { SeriesWithForecast } from "./series";
import { periodsPerYear } from "./forecast";

/** Year-on-year % change of the latest observation. */
export function yoy(s: SeriesWithForecast): number | null {
  const o = s.observations;
  const k = periodsPerYear(s.freq);
  if (o.length <= k) return null;
  const a = o[o.length - 1].value, b = o[o.length - 1 - k].value;
  return s.kind === "rate" ? a - b : ((a - b) / Math.abs(b)) * 100;
}

/** Rebase a series to 100 at the given period (or the first one at/after it). */
export function rebase(obs: Obs[], basePeriod: string): Obs[] {
  const b = obs.find((o) => o.period >= basePeriod);
  if (!b) return [];
  return obs.filter((o) => o.period >= b.period).map((o) => ({ period: o.period, value: (o.value / b.value) * 100 }));
}

/** Collapse monthly/quarterly to annual averages (calendar years with full coverage only). */
export function annualMean(obs: Obs[], perYear: number): Obs[] {
  const by = new Map<string, number[]>();
  for (const o of obs) {
    const y = o.period.slice(0, 4);
    if (!by.has(y)) by.set(y, []);
    by.get(y)!.push(o.value);
  }
  return [...by.entries()].filter(([, v]) => v.length === perYear).map(([period, v]) => ({ period, value: v.reduce((a, b) => a + b, 0) / v.length }));
}

/** Monthly annuity payment. */
export function payment(principal: number, annualRatePct: number, years: number) {
  const r = annualRatePct / 100 / 12, n = years * 12;
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
}
