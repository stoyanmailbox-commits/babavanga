import { describe, expect, it } from "vitest";
import { bridgeShock, dropSpikes, fillGaps, nextPeriod, type Obs } from "../src/lib/forecast";

/** monthly series with a summer peak and 5% yearly growth */
function seasonal(from = "2015-01", months = 120): Obs[] {
  const out: Obs[] = [];
  let p = from;
  for (let i = 0; i < months; i++) {
    const m = i % 12;
    out.push({ period: p, value: 100 * Math.pow(1.05, i / 12) * (m >= 5 && m <= 8 ? 3 : 1) });
    p = nextPeriod(p, "M");
  }
  return out;
}

describe("fillGaps", () => {
  it("fills a short gap close to the true value", () => {
    const full = seasonal();
    const holed = full.filter((o) => o.period !== "2020-07" && o.period !== "2020-08");
    const { obs, filled } = fillGaps(holed, "M");
    expect(filled).toBe(2);
    expect(obs).toHaveLength(full.length);
    const v = obs.find((o) => o.period === "2020-07")!.value;
    const t = full.find((o) => o.period === "2020-07")!.value;
    expect(Math.abs(v / t - 1)).toBeLessThan(0.01);
  });
  it("cuts at a gap that is too long to fill", () => {
    const holed = seasonal().filter((o) => !o.period.startsWith("2017"));
    const { obs } = fillGaps(holed, "M");
    expect(obs[0].period).toBe("2018-01");
  });
});

describe("bridgeShock", () => {
  it("replaces a collapse with a path between the years around it", () => {
    const full = seasonal();
    const hit = full.map((o) => (o.period >= "2020-03" && o.period <= "2021-12" ? { ...o, value: o.value * 0.1 } : o));
    const { obs, bridged } = bridgeShock(hit, "M", "2020-03", "2021-12");
    expect(bridged).toBe(22);
    const v = obs.find((o) => o.period === "2020-07")!.value;
    const t = full.find((o) => o.period === "2020-07")!.value;
    expect(Math.abs(v / t - 1)).toBeLessThan(0.01);
  });
});

describe("dropSpikes", () => {
  it("drops a misplaced-digit value but keeps real seasonal peaks", () => {
    const full = seasonal();
    const bad = full.map((o) => (o.period === "2019-07" ? { ...o, value: o.value / 10 } : o));
    const { dropped } = dropSpikes(bad, "M");
    expect(dropped).toEqual(["2019-07"]);
    expect(dropSpikes(full, "M").dropped).toEqual([]);
  });
});
