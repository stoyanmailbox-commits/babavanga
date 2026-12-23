import { describe, expect, it } from "vitest";
import { homeData, householdData, payData, raiseData } from "../src/lib/tools";
import { limitsIn, maxHome } from "../src/lib/loan";
import { parseTyped } from "../src/lib/typed";

describe("typed numbers", () => {
  it("reads what people type", () => {
    const cases: [string, number, number | null][] = [
      ["850", 0, 850], ["1 300", 0, 1300], ["1\u00a0300", 0, 1300], ["1,300", 0, 1300], ["1.300", 0, 1300], ["1,250,000", 0, 1250000], ["€45", 0, 45],
      ["12,6", 0, 13], ["2,4", 1, 2.4], ["2.45", 1, 2.5], ["2,", 1, 2], ["", 0, null], [",", 1, null], ["1,2,3", 1, null],
    ];
    for (const [text, d, n] of cases) expect(parseTyped(text, d), text).toBe(n);
  });
});

describe("opening numbers", () => {
  it("describe an ordinary person", () => {
    const { typical, average, minWage } = payData("bg");
    expect(typical).toBeGreaterThan(minWage);
    expect(typical).toBeLessThan(average);
    expect(raiseData().pay).toBe(typical);
    const { income, rate } = homeData();
    expect(householdData().income).toBe(income);
    expect(income).toBeGreaterThan(typical);
    // an average home loan, not the largest possible one
    const { loan } = maxHome({ income, debts: 0, savings: 25000, rate, years: 30 }, limitsIn("2026-12").now);
    expect(loan).toBeGreaterThan(120000);
    expect(loan).toBeLessThan(160000);
  });
});
