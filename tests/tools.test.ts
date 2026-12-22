import { describe, expect, it } from "vitest";
import { lastMonths } from "../scripts/ingest/adapters/tools";
import { costIn, GROUPS, inflation, type Group } from "../src/lib/basket";
import { net, payrollIn } from "../src/lib/pay";
import { accountPath, depositPath } from "../src/lib/savings";
import { payrollRate, taxes } from "../src/lib/tax";
import { getSeries, getTable } from "../src/lib/data";
import { inflationData, savingsData, taxData } from "../src/lib/tools";

const RULES = payrollIn("2026-12");

describe("taxes", () => {
  it("adds up for €1,000 gross", () => {
    const t = taxes(1000, { taxed: 0.6, fuel: 10 }, RULES);
    expect(t.cost).toBeCloseTo(1189.2, 6);
    expect(t.employee).toBeCloseTo(137.8, 6);
    expect(t.income).toBeCloseTo(86.22, 6);
    expect(t.net).toBeCloseTo(775.98, 6);
    expect(t.vat).toBeCloseTo((775.98 * 0.6) / 6, 6);
    expect(t.excise).toBeCloseTo(3.5, 6);
    expect(t.employer + t.employee + t.income + t.net).toBeCloseTo(t.cost, 6);
    expect(t.rate).toBeCloseTo(t.total / t.cost, 9);
  });
  it("agrees with the take-home pay used by the other tools", () => {
    for (const g of [620, 1458, 2350, 6000]) expect(taxes(g, { taxed: 0, fuel: 0 }).net).toBeCloseTo(net(g), 6);
  });
  it("takes a flat share up to the cap and a falling one above it", () => {
    expect(payrollRate(700, RULES)).toBeCloseTo(payrollRate(2300, RULES), 9);
    expect(payrollRate(4000, RULES)).toBeLessThan(payrollRate(2300, RULES));
    expect(payrollRate(8000, RULES)).toBeLessThan(payrollRate(4000, RULES));
    expect(payrollRate(8000, RULES)).toBeGreaterThan(0.1);
  });
  it("splits the budget completely", () => {
    const d = taxData("bg");
    expect(d.budget.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1, 9);
    expect(d.budget).toHaveLength(10);
  });
});

describe("own inflation", () => {
  const g = (weight: number, ...prices: number[]): Group => ({ id: "x", name: { bg: "", en: "" }, weight, prices });
  it("prices today's shopping as it was", () => {
    const groups = [g(0.5, 0.5, 1), g(0.5, 1, 1)];
    expect(costIn(groups, [100, 100], 0)).toBe(150);
    expect(inflation(groups, [100, 100], 0)).toBeCloseTo(33.333, 2);
    expect(inflation(groups, [0, 80], 0)).toBeCloseTo(0, 9);
    expect(inflation(groups, [0, 0], 0)).toBeNull();
  });
  it("covers the whole official basket once", () => {
    const used = GROUPS.flatMap((x) => x.of).sort();
    expect(used).toEqual(getTable("price-weights")!.rows.map((r) => r.code).sort());
    expect(inflationData().groups.reduce((a, x) => a + x.weight, 0)).toBeCloseTo(1, 4);
  });
  it("gives the average basket nearly the published inflation", () => {
    const { months, groups } = inflationData();
    const cpi = new Map(getSeries("hicp-total")!.observations.map((o) => [o.period, o.value]));
    for (const [years, tolerance] of [[1, 0.2], [3, 1.5], [5, 4]]) {
      const i = months.length - 1 - years * 12;
      const official = (cpi.get(months.at(-1)!)! / cpi.get(months[i])! - 1) * 100;
      expect(Math.abs(inflation(groups, groups.map((x) => x.weight), i)! - official), `${years} years`).toBeLessThan(tolerance);
    }
  });
  it("refuses a table with a gap", () => {
    expect(() => lastMonths(new Map([["CP01", { "2026-01": 100 }]]), 1)).toThrow();
  });
});

describe("savings", () => {
  const months = Array.from({ length: 25 }, (_, i) => `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`);
  it("renews deposits at the rate of the day", () => {
    const rates = months.map((m) => [m, m < "2021-01" ? 10 : 20] as [string, number]);
    const path = depositPath(rates, "2020-01", months);
    expect(path[0]).toBe(1);
    expect(path[6]).toBeCloseTo(1.05, 9);
    expect(path[12]).toBeCloseTo(1.1, 9);
    expect(path[24]).toBeCloseTo(1.32, 9);
  });
  it("adds monthly interest to accounts and keeps the last rate when one is missing", () => {
    const path = accountPath([["2020-01", 12]], "2020-01", months);
    expect(path[2]).toBeCloseTo(1.01 ** 2, 9);
  });
  it("has rates and prices from the same month", () => {
    const d = savingsData();
    expect([d.cpi[0][0], d.account[0][0], d.deposit[0][0]]).toEqual(["2007-01", "2007-01", "2007-01"]);
  });
});
