import { describe, expect, it } from "vitest";
import { driverForecast, quarterly } from "../src/lib/drivers";
import { nextPeriod, type Obs } from "../src/lib/forecast";

const series = (start: string, f: "M" | "Q", n: number, fn: (i: number) => number): Obs[] => {
  let p = start;
  return Array.from({ length: n }, (_, i) => {
    const o = { period: p, value: fn(i) };
    p = nextPeriod(p, f);
    return o;
  });
};

describe("quarterly", () => {
  it("averages or sums complete quarters only", () => {
    const m = series("2020-01", "M", 7, (i) => i + 1);
    expect(quarterly(m)).toEqual([{ period: "2020-Q1", value: 2 }, { period: "2020-Q2", value: 5 }]);
    expect(quarterly(m, "sum")[1].value).toBe(15);
  });
});

describe("driverForecast", () => {
  // Synthetic economy: 2%/yr inflation, real prices grow 1%/qtr, drivers wiggle.
  const wig = (i: number, a: number) => 1 + a * Math.sin(i / 3);
  const nq = 72;
  const price = series("2008-Q1", "Q", nq, (i) => 100 * Math.pow(1.01 * Math.pow(1.02, 0.25), i) * wig(i, 0.01));
  const cpi = series("2008-01", "M", nq * 3 + 3, (i) => 100 * Math.pow(1.02, i / 12));
  const credit = series("2008-01", "M", nq * 3 + 3, (i) => 50 * Math.pow(1.03, i / 12) * wig(i / 3, 0.1));
  const rate = series("2008-01", "M", nq * 3 + 3, (i) => 4 + Math.sin(i / 20));
  const permits = series("2008-Q1", "Q", nq + 1, (i) => 100 * wig(i, 0.2));
  const wages = series("2008-Q1", "Q", nq + 1, (i) => 100 * Math.pow(1.015, i));
  const f = driverForecast({ price, cpi, credit, rate, permits, wages }, { backtest: false, lambda: 8, scale: 1 });

  it("produces a 4-quarter fan with ordered bands", () => {
    expect(f).not.toBeNull();
    expect(f!.points).toHaveLength(4);
    for (const p of f!.points) expect(p.p10).toBeLessThanOrEqual(p.p90);
  });

  it("recovers roughly the underlying growth and inflation", () => {
    const last = price.at(-1)!.value;
    const chg = (f!.points[3].p50 / last - 1) * 100;
    expect(chg).toBeGreaterThan(3); // ~4% real + 2% inflation, allowing for model noise
    expect(chg).toBeLessThan(9);
    expect(f!.inflationPct).toBeGreaterThan(1.5);
    expect(f!.inflationPct).toBeLessThan(2.5);
    const p = f!.probs;
    expect(p.fall + p.stagnate + p.rise).toBeCloseTo(1, 5);
  });
});
