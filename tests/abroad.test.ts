import { describe, expect, it } from "vitest";
import { ABROAD, agesAbroad, factsAbroad, incomeAbroad, loansAbroad, pensionAbroad, pricesAbroad, raiseAbroad, savingsAbroad, taxAbroad } from "../src/lib/abroad";
import { inflation } from "../src/lib/basket";
import { against, inPlace, placeName } from "../src/lib/europe";
import { payrollRate } from "../src/lib/tax";
import { europeData, generationData, householdData, inflationData, savingsData } from "../src/lib/tools";

describe("figures for the other EU countries", () => {
  it("covers all 26 of them and the EU in every tool", () => {
    expect(ABROAD).toHaveLength(27);
    for (const list of [incomeAbroad("2025"), pricesAbroad().countries, agesAbroad().countries]) expect(list.map((c) => c.code)).toEqual(ABROAD);
    expect(raiseAbroad().countries).toHaveLength(28);
    expect(pensionAbroad().countries).toHaveLength(28);
    // the euro area: 20 other countries and the average
    expect(loansAbroad()).toHaveLength(21);
    expect(savingsAbroad()).toHaveLength(21);
  });

  it("has incomes that rise from poor to rich, from the same survey as Bulgaria's", () => {
    for (const c of householdData().europe) {
      expect(c.points.length).toBeGreaterThanOrEqual(11);
      c.points.forEach((p, i) => i && expect(p.value).toBeGreaterThan(c.points[i - 1].value));
    }
  });

  it("works out Bulgaria's own basket change close to the published total", () => {
    const { groups, months, europe } = inflationData();
    const from = months.indexOf(`${Number(europe.to.slice(0, 4)) - 1}${europe.to.slice(4)}`);
    const own = inflation(groups, groups.map((g) => g.weight), from)!;
    const row = raiseAbroad().countries.find((c) => c.code === "BG")!.prices;
    expect(own).toBeCloseTo((row.at(-1)! / row.at(-13)! - 1) * 100, 0);
    for (const c of europe.countries) for (const y of [1, 3, 5]) {
      expect(c.then[y]).toHaveLength(groups.length);
      c.then[y].forEach((v) => expect(v).toBeGreaterThan(0.3));
    }
  });

  it("puts the average basket abroad near that country's published inflation", () => {
    // Bulgarian weights are not theirs, so only roughly
    const { groups, europe } = inflationData();
    const eu = europe.countries.find((c) => c.code === "EU27_2020")!;
    const mine = (1 / groups.reduce((a, g, i) => a + g.weight * eu.then[1][i], 0) - 1) * 100;
    expect(Math.abs(mine - eu.average[1])).toBeLessThan(1.5);
  });

  it("agrees with the tax tool on what is taken from work in Bulgaria", () => {
    expect(Math.abs(taxAbroad().countries.BG.wedge - payrollRate(1000) * 100)).toBeLessThan(1);
  });

  it("starts savings only where rates existed and never shrinks a sum in the bank by much", () => {
    const { europe } = savingsData();
    for (const c of europe) for (const y of Object.values(c.years)) {
      expect(y.prices).toBeGreaterThan(0.9);
      if (y.account !== null) expect(y.account).toBeGreaterThan(0.97);
      if (y.deposit !== null) expect(y.deposit).toBeGreaterThan(0.97);
    }
    expect(europe.find((c) => c.code === "HR")!.years["2010"].deposit).toBeNull();
    expect(europe.find((c) => c.code === "DE")!.years["2010"].deposit).not.toBeNull();
  });

  it("has sensible pension ages and fewer years left at every later age", () => {
    for (const c of pensionAbroad().countries) for (const s of ["F", "M"] as const) {
      expect(c.start[s]).toBeGreaterThan(55);
      expect(c.start[s]).toBeLessThan(70);
      c.left[s].forEach((v, i) => i && expect(v).toBeLessThan(c.left[s][i - 1]));
    }
  });

  it("counts ages for the same year as Bulgaria's, adding up to nearly everyone", () => {
    const g = generationData();
    expect(Number(g.europe.year)).toBe(g.year);
    for (const c of g.europe.countries) {
      const sum = c.per.reduce((a, b) => a + b, 0);
      expect(sum).toBeGreaterThan(99_800);
      expect(sum).toBeLessThanOrEqual(100_010);
    }
  });

  it("gives whole countries the district measures", () => {
    const f = factsAbroad({ gdp: "2024", people: "2026", nights: "2025", income: "2025" }, europeData().countries);
    const de = f.find((c) => c.code === "DE")!.values;
    expect(de.gdp).toBeGreaterThan(40_000);
    expect(Math.abs(de.people)).toBeLessThan(15);
    expect(de.nights).toBeGreaterThan(3);
    expect(f.every((c) => Object.values(c.values).every(Number.isFinite))).toBe(true);
  });
});

describe("names and comparisons", () => {
  it("names the euro area and the averages", () => {
    expect(inPlace("EA", "bg")).toBe("в еврозоната");
    expect(placeName("EU27_2020", "bg")).toBe("Средно за ЕС");
    expect(placeName("DE", "en")).toBe("Germany");
  });
  it("says times when it is about double, per cent below that", () => {
    expect(against("bg", 3.6, "повече", "по-малко", "същото")).toBe("3,6 пъти повече");
    expect(against("bg", 1.2, "повече", "по-малко", "същото")).toBe("с 20% повече");
    expect(against("en", 0.8, "more", "less", "the same")).toBe("20% less");
    expect(against("en", 1.001, "more", "less", "the same")).toBe("the same");
  });
});
