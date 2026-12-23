import { describe, expect, it } from "vitest";
import { CAPS, capChange, capNext, capNow } from "../src/lib/caps";
import { CITIES, cityAgainstPay } from "../src/lib/cities";
import { gdpEurope, gdpYears, minWagesEurope } from "../src/lib/economy";
import { payrollIn } from "../src/lib/pay";
import { sectorPay, sectorYears } from "../src/lib/sectors";

describe("social security cap", () => {
  it("agrees with the rules the salary tools use", () => {
    for (const m of ["2026-12", "2027-01", "2027-06"]) expect(capNow(m).value).toBe(payrollIn(m).cap);
  });
  it("leads with the coming amount, then with the current one", () => {
    expect([capChange("2026-12").before.value, capChange("2026-12").main.value]).toEqual([2300, 2400]);
    expect([capChange("2027-02").before.value, capChange("2027-02").main.value]).toEqual([2300, 2400]);
    expect(capNext("2027-02")).toBeNull();
  });
  it("rises over time", () => {
    for (let i = 1; i < CAPS.length; i++) {
      expect(CAPS[i].from > CAPS[i - 1].from).toBe(true);
      expect(CAPS[i].value).toBeGreaterThan(CAPS[i - 1].value);
    }
  });
});

describe("answer pages", () => {
  it("ranks all sectors and has them by year", () => {
    const { rows } = sectorPay("bg");
    expect(rows.length).toBe(19);
    expect(rows.every((r) => r.pay > 0 && Number.isFinite(r.year))).toBe(true);
    expect(sectorYears()[1].values.every((v) => v !== null)).toBe(true);
  });
  it("keeps total GDP and GDP per person in step", () => {
    const y = gdpYears()[0], people = (y.total * 1e6) / y.person!;
    expect(people).toBeGreaterThan(6e6);
    expect(people).toBeLessThan(7e6);
    expect(gdpEurope().rows.length).toBe(28);
  });
  it("values minimum wages at Bulgarian prices", () => {
    const { rows } = minWagesEurope(), home = rows.find((r) => r.code === "BG")!;
    expect(home.buys).toBeCloseTo(home.v, 6);
    expect(rows.every((r) => r.buys > 0)).toBe(true);
  });
  it("compares every city's prices with pay in its district", () => {
    for (const c of CITIES) expect(cityAgainstPay(c.slug, 5), c.slug).not.toBeNull();
  });
});
