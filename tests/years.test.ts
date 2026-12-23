import { describe, expect, it } from "vitest";
import { minWageNext, minWageNow, minWages } from "../src/lib/minwage";
import { byYear } from "../src/lib/years";

const quarters = (y: number, v: number[]) => v.map((value, i) => ({ period: `${y}-Q${i + 1}`, value }));

describe("figures by year", () => {
  const obs = [...quarters(2024, [1, 2, 3, 4]), ...quarters(2025, [2, 4, 6, 8]), ...quarters(2026, [3, 6])];
  it("averages, adds up or takes the end of the year", () => {
    expect(byYear(obs, "Q", "mean").map((r) => r.value)).toEqual([4.5, 5, 2.5]);
    expect(byYear(obs, "Q", "sum").map((r) => r.value)).toEqual([9, 20, 10]);
    expect(byYear(obs, "Q", "end").map((r) => r.value)).toEqual([6, 8, 4]);
  });
  it("compares an unfinished year with the same quarters a year earlier", () => {
    expect(byYear(obs, "Q", "mean")[0]).toEqual({ year: "2026", value: 4.5, before: 3, to: "2026-Q2" });
    expect(byYear(obs, "Q", "end")[0].before).toBe(4);
    expect(byYear(obs, "Q", "mean")[2]).toMatchObject({ year: "2024", before: null, to: null });
  });
  it("leaves out an earlier year with missing quarters", () => {
    expect(byYear([...quarters(2023, [1, 2]), ...obs], "Q", "mean").map((r) => r.year)).toEqual(["2026", "2025", "2024"]);
  });
});

describe("minimum wage", () => {
  it("switches to the decreed amount on the day it takes effect", () => {
    expect([minWageNow("2026-12").gross, minWageNext("2026-12")?.gross]).toEqual([620, 660]);
    expect(minWageNow("2027-01").gross).toBe(660);
  });
  it("lists each change once, in order", () => {
    const w = minWages();
    expect(w[0].from).toBe("1999-01");
    expect(w.every((x, i) => !i || (x.from > w[i - 1].from && x.gross > w[i - 1].gross))).toBe(true);
  });
});
