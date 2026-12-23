import { describe, expect, it } from "vitest";
import { gross, net, PAYROLL, payPoints, payrollIn, probit, shareBelow, valueAt } from "../src/lib/pay";
import { generationData, householdData, payData } from "../src/lib/tools";
import { ageCode } from "../scripts/ingest/adapters/tools";
import { yearsFromHalves } from "../scripts/ingest/adapters/eurostat";
import { polarity, toneText } from "../src/components/tone";

const SURVEY = { p10: 372, median: 684, p90: 1672, lowShare: 27.25 };

describe("take-home pay", () => {
  it("takes contributions up to the cap and 10% tax", () => {
    expect(net(1000)).toBeCloseTo((1000 - 137.8) * 0.9, 6);
    expect(net(5000)).toBeCloseTo((5000 - 0.1378 * PAYROLL.cap) * 0.9, 6);
  });
  it("moves to the higher cap in January 2027", () => {
    expect([payrollIn("2026-12").cap, payrollIn("2027-01").cap, payrollIn("2028-05").cap]).toEqual([2300, 2400, 2400]);
  });
  it("gross undoes net on both sides of the cap", () => {
    for (const g of [500, 1458, PAYROLL.cap - 1, PAYROLL.cap, PAYROLL.cap + 1, 9000]) expect(gross(net(g))).toBeCloseTo(g, 6);
  });
});

describe("pay percentile", () => {
  const pts = payPoints(SURVEY, 1);
  it("matches a known normal quantile", () => expect(probit(0.975)).toBeCloseTo(1.959964, 5));
  it("returns the published points exactly", () => {
    expect(shareBelow(pts, 372)).toBeCloseTo(0.1, 6);
    expect(shareBelow(pts, 456)).toBeCloseTo(0.2725, 6);
    expect(shareBelow(pts, 684)).toBeCloseTo(0.5, 6);
    expect(shareBelow(pts, 1672)).toBeCloseTo(0.9, 6);
  });
  it("rises with pay and inverts", () => {
    let last = 0;
    for (let v = 200; v < 8000; v += 50) {
      const s = shareBelow(pts, v);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
    for (const s of [0.05, 0.3, 0.66, 0.95, 0.99]) expect(shareBelow(pts, valueAt(pts, s))).toBeCloseTo(s, 6);
  });
  it("implies the average wage the survey published (€865), which it was not told", () => {
    let sum = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) sum += valueAt(pts, (i + 0.5) / n);
    expect(Math.abs(sum / n / 865 - 1)).toBeLessThan(0.05);
  });
  it("keeps the lowest tenth above a minimum wage that outran average pay", () => {
    const p = payPoints(SURVEY, 1.5, { then: 363, now: 620 });
    expect(p[0].value).toBeGreaterThan(620);
    expect(p.every((x, i) => i === 0 || x.value > p[i - 1].value)).toBe(true);
  });
});

describe("tool data", () => {
  it("the method, run on 2018, lands near what the 2022 survey found", () => {
    const d = payData("en");
    for (const r of d.check.rows) expect(Math.abs(r.estimate / r.actual - 1), r.label).toBeLessThan(0.15);
    expect(d.points[0].value).toBeGreaterThan(d.minWage);
    const avg = shareBelow(d.points, d.average);
    expect(avg).toBeGreaterThan(0.55);
    expect(avg).toBeLessThan(0.8);
  });
  it("household cut-offs rise and include the median", () => {
    const { points } = householdData();
    expect(points.length).toBeGreaterThanOrEqual(18);
    expect(points.some((p) => p.share === 0.5)).toBe(true);
    points.forEach((p, i) => i && expect(p.value).toBeGreaterThan(points[i - 1].value));
  });
  it("has every age once", () => {
    const g = generationData();
    expect(g.people.length).toBe(101);
    expect(g.people.reduce((a, b) => a + b, 0)).toBeGreaterThan(6e6);
    expect(g.births["1980"]).toBeGreaterThan(100000);
  });
});

describe("ingest helpers", () => {
  it("reads single ages, not bands", () => {
    expect([ageCode("Y_LT1"), ageCode("Y7"), ageCode("Y_OPEN"), ageCode("TOTAL"), ageCode("UNK")]).toEqual(["000", "007", "100", null, null]);
  });
  it("averages half-years, full years only", () => {
    expect(yearsFromHalves([{ period: "2024-S1", value: 1 }, { period: "2024-S2", value: 3 }, { period: "2025-S1", value: 9 }])).toEqual([{ period: "2024", value: 2 }]);
  });
});

describe("good and bad news colours", () => {
  it("flips where a rise is bad", () => {
    expect(toneText(1, polarity("wage-month"))).toBe("text-good");
    expect(toneText(-1, polarity("wage-month"))).toBe("text-bad");
    expect(toneText(1, polarity("safe-road-deaths"))).toBe("text-bad");
    expect(toneText(-1, polarity("unemployment"))).toBe("text-good");
    expect(toneText(5, polarity("fin-spend-gf07"))).toBe("text-ink");
  });
});

describe("rules already passed for later", () => {
  const next = payrollIn("2027-01");
  it("only changes pay above the old ceiling", () => {
    const now = payrollIn("2026-12");
    expect(net(2000, next)).toBeCloseTo(net(2000, now), 6);
    // worked example: €2,500 gross leaves €1,964.75 under the €2,300 ceiling and €1,952.35 under €2,400
    expect(net(2500, now)).toBeCloseTo(1964.75, 2);
    expect(net(2500, next)).toBeCloseTo(1952.35, 2);
    for (const g of [660, 2350, 2400, 5000]) expect(gross(net(g, next), next)).toBeCloseTo(g, 6);
  });
});
