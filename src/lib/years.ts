// Series as one figure a year: what people mean when they look for a statistic "by year".
import type { Obs } from "./forecast";

/** "mean": prices, pay, rates; "sum": flows such as exports; "end": amounts standing at the end of the year. */
export type How = "mean" | "sum" | "end";
/** `to` is the last period of an unfinished year; `before` is the same stretch of the year before. */
export type YearRow = { year: string; value: number; before: number | null; to: string | null };

const PER_YEAR = { A: 1, Q: 4, M: 12 } as Record<string, number>;

/** Newest first. An unfinished year is compared with the same months a year earlier, never with a whole year. */
export function byYear(obs: Obs[], freq: string, how: How): YearRow[] {
  const at = new Map(obs.map((o) => [o.period, o.value]));
  const years = Map.groupBy(obs, (o) => o.period.slice(0, 4));
  const newest = obs.at(-1)!.period.slice(0, 4), full = PER_YEAR[freq] ?? 1;
  const put = (v: number[]) => (how === "end" ? v.at(-1)! : v.reduce((a, b) => a + b, 0) / (how === "mean" ? v.length : 1));
  return [...years]
    // a year with a gap in it would give a wrong average, unless it is the one still running
    .filter(([y, o]) => o.length === full || y === newest || (how === "end" && /(Q4|12)$/.test(o.at(-1)!.period)))
    .map(([year, o]) => {
      const prev = o.map((x) => at.get(`${Number(year) - 1}${x.period.slice(4)}`));
      const known = how === "end" ? prev.at(-1) !== undefined : prev.every((v) => v !== undefined);
      return { year, value: put(o.map((x) => x.value)), before: known ? put(prev.map((v) => v ?? 0)) : null, to: o.length < full && year === newest ? o.at(-1)!.period : null };
    })
    .reverse();
}
