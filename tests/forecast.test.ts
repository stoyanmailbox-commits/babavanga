import { describe, expect, it } from "vitest";
import { forecast, nextPeriod, seasonalFactors, type Obs } from "../src/lib/forecast";

const quarterly = (n: number, f: (i: number) => number): Obs[] => {
  let p = "2010-Q1";
  return Array.from({ length: n }, (_, i) => {
    const o = { period: p, value: f(i) };
    p = nextPeriod(p, "Q");
    return o;
  });
};

describe("nextPeriod", () => {
  it("rolls months, quarters and years", () => {
    expect(nextPeriod("2025-12", "M")).toBe("2026-01");
    expect(nextPeriod("2025-Q4", "Q")).toBe("2026-Q1");
    expect(nextPeriod("2025-Q2", "Q", 4)).toBe("2026-Q2");
    expect(nextPeriod("2025", "A")).toBe("2026");
  });
});

describe("forecast", () => {
  it("continues a steady 2%/quarter trend upward with ordered bands", () => {
    const noise = [1, -1, 0.5, -0.5, 0.2];
    const obs = quarterly(60, (i) => 100 * Math.pow(1.02, i) * (1 + noise[i % 5] * 0.005));
    const f = forecast(obs, "Q");
    expect(f.horizon).toBe(4);
    expect(f.points[0].period).toBe(nextPeriod(obs.at(-1)!.period, "Q"));
    for (const p of f.points) {
      expect(p.p10).toBeLessThanOrEqual(p.p25);
      expect(p.p25).toBeLessThanOrEqual(p.p75);
      expect(p.p75).toBeLessThanOrEqual(p.p90);
    }
    expect(f.medianChangePct).toBeGreaterThan(3);
    expect(f.medianChangePct).toBeLessThan(10);
    expect(f.probUp).toBeGreaterThan(0.9);
    expect(f.backtest!.mape).toBeLessThan(5);
  });

  it("is uncertain about a flat random walk", () => {
    let v = 100;
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const obs = quarterly(60, () => (v *= 1 + r() * 0.04));
    const f = forecast(obs, "Q");
    expect(f.probUp).toBeGreaterThan(0.2);
    expect(f.probUp).toBeLessThan(0.85);
    expect(f.points[3].p90 - f.points[3].p10).toBeGreaterThan(f.points[0].p90 - f.points[0].p10);
  });

  it("detects and reapplies seasonality", () => {
    const season = [0.8, 1.1, 1.25, 0.85];
    const obs = quarterly(48, (i) => 1000 * season[i % 4] * (1 + i * 0.005));
    expect(seasonalFactors(obs.map((o) => o.value), 4)).not.toBeNull();
    const f = forecast(obs, "Q");
    const vals = f.points.map((p) => p.p50);
    expect(Math.max(...vals) / Math.min(...vals)).toBeGreaterThan(1.3);
  });

  it("is deterministic", () => {
    const obs = quarterly(40, (i) => 50 + i + (i % 3));
    expect(forecast(obs, "Q")).toEqual(forecast(obs, "Q"));
  });
});
