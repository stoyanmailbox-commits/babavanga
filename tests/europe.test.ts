import { describe, expect, it } from "vitest";
import { EU, EU_AVERAGE, inPlace, netIn } from "../src/lib/europe";
import { europeData, payData } from "../src/lib/tools";

describe("pay across the EU", () => {
  const { countries, behind, surveyYear, quarter } = europeData();
  const by = (c: string) => countries.find((x) => x.code === c)!;
  it("has the EU and every other member", () => {
    expect(countries).toHaveLength(27);
    expect(Object.keys(EU)).toHaveLength(28);
    expect(by("BG")).toBeUndefined();
    expect(quarter > `${surveyYear}-Q4`).toBe(true);
    expect(behind.length).toBeLessThan(6);
  });
  it("has plausible figures", () => {
    for (const c of countries) {
      const [d1, med, d9] = c.points.map((p) => p.value);
      expect(d1 < med && med < c.average && c.average < d9, c.code).toBe(true);
      expect(c.worth, c.code).toBeGreaterThan(0.3);
      expect(c.worth, c.code).toBeLessThan(1.2);
    }
    expect(by(EU_AVERAGE).average).toBeGreaterThan(payData("bg").average);
    expect(by("DE").points[1].value).toBeGreaterThan(by("RO").points[1].value);
  });
  it("takes tax without ever paying less for earning more", () => {
    for (const c of countries) {
      let last = 0;
      for (let g = 200; g < 20000; g += 100) {
        const n = netIn(c, g);
        expect(n, `${c.code} ${g}`).toBeGreaterThan(last);
        expect(n, `${c.code} ${g}`).toBeLessThan(g * 1.05);
        last = n;
      }
      for (const t of c.tax) expect(netIn(c, t.gross)).toBeCloseTo(t.net, 6);
    }
  });
  it("puts names into sentences", () => {
    expect([inPlace("FR", "bg"), inPlace("DE", "bg"), inPlace(EU_AVERAGE, "en"), inPlace("NL", "en"), inPlace("IT", "en")]).toEqual(["във Франция", "в Германия", "in the EU", "in the Netherlands", "in Italy"]);
  });
});
