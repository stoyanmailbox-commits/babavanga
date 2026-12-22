import { describe, expect, it } from "vitest";
import { endMonth, indicatorTilt, type Indicator } from "../src/lib/indicators";
import { nextPeriod, rng, type Obs } from "../src/lib/forecast";

const months = (n: number, f: (i: number) => number): Obs[] => Array.from({ length: n }, (_, i) => ({ period: nextPeriod("2005-01", "M", i), value: f(i) }));

/** target whose yearly growth follows a driver 12 months later */
function world(seed: number) {
  const r = rng(seed);
  const n = 250;
  const drv: number[] = [];
  for (let i = 0; i < n; i++) drv.push(100 * Math.exp(0.2 * Math.sin(i / 9) + 0.01 * r()));
  const y: number[] = [];
  let lvl = Math.log(100);
  for (let i = 0; i < n; i++) {
    const j = i - 12;
    const g = j >= 12 ? Math.log(drv[j] / drv[j - 12]) : 0;
    lvl += 0.002 + 0.05 * g + 0.002 * (r() - 0.5);
    y.push(Math.exp(lvl));
  }
  return { target: months(n, (i) => y[i]), driver: months(n, (i) => drv[i]) };
}

describe("indicator model", () => {
  it("dates periods of any frequency by their end", () => {
    expect(endMonth("2025-Q2")).toBe(endMonth("2025-06"));
    expect(endMonth("2025")).toBe(endMonth("2025-12"));
  });

  it("uses a variable that leads the target, and names it", () => {
    const w = world(3);
    const t = indicatorTilt({ id: "y", obs: w.target, freq: "M" }, [{ id: "x", obs: w.driver, freq: "M", rate: false }]);
    expect(t?.summary.kind).toBe("variables");
    expect(t!.summary.top.map((v) => v.id)).toContain("x");
  });

  it("gives no say to pure noise on a trend that is already right", () => {
    const r = rng(9);
    const target = months(240, (i) => 100 * Math.exp(0.003 * i + 0.002 * (r() - 0.5)));
    const pool: Indicator[] = Array.from({ length: 12 }, (_, k) => ({ id: `n${k}`, freq: "M", rate: true, obs: months(240, () => r() * 10) }));
    const t = indicatorTilt({ id: "y", obs: target, freq: "M" }, pool);
    expect(Math.abs(t?.summary.effect ?? 0)).toBeLessThan(1);
  });

  it("never looks ahead: later data do not change a past correction", () => {
    const w = world(5);
    const pool = (n: number): Indicator[] => [{ id: "x", obs: w.driver.slice(0, n), freq: "M", rate: false }];
    const full = indicatorTilt({ id: "y", obs: w.target, freq: "M" }, pool(250));
    const end = 250 - 12; // the latest backtest date
    const cut = indicatorTilt({ id: "y", obs: w.target.slice(0, end), freq: "M" }, pool(end));
    expect(full?.summary.kind).toBe("variables");
    expect(cut?.summary.kind).toBe("variables");
    expect(full!.tilt.at(end)).toBeCloseTo(cut!.tilt.now, 8);
  });
});
