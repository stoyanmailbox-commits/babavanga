import { describe, expect, it } from "vitest";
import { limitsIn, maxHome } from "../src/lib/loan";
import { plan, required, toMonth } from "../src/lib/retire";
import { payment } from "../src/lib/stats";
import { districtData, retireData } from "../src/lib/tools";

const age = (y: number, m = 0) => y * 12 + m;

describe("retirement", () => {
  it("follows the table in the law", () => {
    const table: [number, number, number][] = [
      [2016, age(60, 10), 0], [2026, age(62, 6), age(64, 9)], [2027, age(62, 8), age(64, 10)], [2028, age(62, 10), age(64, 11)], [2029, age(63), age(65)],
      [2030, age(63, 3), age(65)], [2033, age(64), age(65)], [2036, age(64, 9), age(65)], [2037, age(65), age(65)], [2050, age(65), age(65)],
    ];
    for (const [y, f, m] of table) {
      expect(required("F", y).age, `women ${y}`).toBe(f);
      if (m) expect(required("M", y).age, `men ${y}`).toBe(m);
    }
    expect([required("F", 2026).paid, required("F", 2027).paid, required("M", 2026).paid, required("M", 2040).paid]).toEqual([age(36, 10), age(37), age(39, 10), age(40)]);
  });
  const now = toMonth(2026, 11);
  it("finds the month when the age is reached", () => {
    // born in March 1962: 64 years 9 months in December 2026, enough that year; a month younger waits for 64 years 10 months
    expect(plan("M", toMonth(1962, 2), age(41), now - 6)).toMatchObject({ at: toMonth(2026, 11), age: age(64, 9), rule: "general" });
    expect(plan("M", toMonth(1962, 3), age(41), now - 6)).toMatchObject({ at: toMonth(2027, 1), age: age(64, 10), rule: "general" });
    expect(plan("F", toMonth(1985, 5), age(17), now)).toMatchObject({ at: toMonth(2050, 5), age: age(65), rule: "general" });
  });
  it("waits for contributions, and falls back to 67", () => {
    const wait = plan("F", toMonth(1985, 5), age(12), now)!;
    expect(wait).toMatchObject({ rule: "general", paid: age(37) });
    expect(wait.at).toBeGreaterThan(wait.ageReached);
    expect(plan("F", toMonth(1985, 5), age(5), now)).toMatchObject({ rule: "late", age: age(67) });
    expect(plan("F", toMonth(1985, 5), 0, now, age(40))).toBeNull();
  });
  it("says now when already entitled", () => {
    expect(plan("M", toMonth(1960, 0), age(42), now)!.at).toBe(now);
  });
  it("has years of life for both sexes, longer for women", () => {
    const { left } = retireData();
    for (let a = 60; a <= 80; a++) expect(left.F[a], `${a}`).toBeGreaterThan(left.M[a]);
  });
});

describe("home loan", () => {
  const who = { income: 2000, debts: 0, savings: 30000, rate: 2.4, years: 30 };
  it("switches limits in February 2027", () => {
    expect(limitsIn("2027-01")).toMatchObject({ now: { ltv: 0.85, dsti: 0.5 }, next: { ltv: 0.8, dsti: 0.45 } });
    expect(limitsIn("2027-02").now).toMatchObject({ ltv: 0.8, dsti: 0.45 });
    expect(limitsIn("2027-02").next).toBeUndefined();
  });
  it("respects both limits, and one of them exactly", () => {
    for (const savings of [5000, 30000, 200000])
      for (const l of [limitsIn("2027-01").now, limitsIn("2027-02").now]) {
        const r = maxHome({ ...who, savings, debts: 100 }, l);
        const ltv = r.loan / r.home, dsti = (r.payment + 100) / who.income;
        expect(ltv).toBeLessThanOrEqual(l.ltv + 1e-9);
        expect(dsti).toBeLessThanOrEqual(l.dsti + 1e-9);
        expect(r.stops === "income" ? dsti : ltv).toBeCloseTo(r.stops === "income" ? l.dsti : l.ltv, 9);
      }
  });
  it("lends nothing without savings or room in income", () => {
    const l = limitsIn("2027-01").now;
    expect(maxHome({ ...who, savings: 0 }, l).loan).toBe(0);
    expect(maxHome({ ...who, debts: 1500 }, l).loan).toBe(0);
    expect(payment(100000, 0, 10)).toBeCloseTo(833.33, 1);
  });
});

describe("districts", () => {
  it("has every measure for all 28", () => {
    const d = districtData("bg");
    expect(d.districts).toHaveLength(28);
    for (const m of d.metrics) {
      expect(Object.keys(m.values), m.id).toHaveLength(28);
      expect(Object.values(m.values).every(Number.isFinite), m.id).toBe(true);
    }
  });
});
