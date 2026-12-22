import { describe, expect, it } from "vitest";
import { parseFilters } from "../scripts/lib/infostat";
import { deaths, NSI_FIRST, percentOf, preferNsi, yearlyGrowth } from "../scripts/lib/nsiFirst";
import type { Series } from "../src/lib/series";

const o = (from: number, ...v: number[]) => v.map((value, i) => ({ period: String(from + i), value }));
const source = { name: { bg: "НСИ", en: "NSI" }, url: "nsi", dataset: "Infostat 1" };
const backup = (observations: Series["observations"]): Series => ({
  id: "x", title: { bg: "", en: "" }, unit: { bg: "", en: "index, 2015 = 100" }, freq: "A", fetchedAt: "", sourceUpdated: "then",
  source: { name: { bg: "Евростат", en: "Eurostat" }, url: "es", dataset: "es_x" }, observations,
});

describe("NSI first", () => {
  it("shows NSI, with Eurostat's earlier years credited", () => {
    const s = preferNsi(o(2002, 12, 13, 14), backup(o(2000, 10, 11, 12, 13)), source);
    expect(s.source).toBe(source);
    expect(s.observations).toEqual(o(2000, 10, 11, 12, 13, 14));
    expect(s.earlier).toMatchObject({ before: "2002", source: { dataset: "es_x" } });
    expect(s.sourceUpdated).toBeUndefined();
  });
  it("scales the earlier years when the base year differs", () => {
    const s = preferNsi(o(2001, 50, 60), backup(o(2000, 80, 100, 120)), source, { rebase: true });
    expect(s.observations).toEqual(o(2000, 40, 50, 60));
  });
  it("refuses a new base year nobody declared, a stale table, a gap and duplicates", () => {
    const b = backup(o(2000, 80, 100, 120));
    expect(() => preferNsi(o(2000, 40, 50, 60), b, source)).toThrow(/differs/);
    expect(() => preferNsi(o(2000, 80, 100), b, source)).toThrow(/stops at 2001/);
    expect(() => preferNsi([...o(2000, 80), ...o(2002, 120)], b, source)).toThrow(/no value for 2001/);
    expect(() => preferNsi([...o(2002, 120), ...o(2002, 120)], b, source)).toThrow(/several/);
  });
  it("starts at `from`, and never joins series that count differently", () => {
    const b = backup(o(2000, 80, 100, 120));
    expect(preferNsi(o(2000, 999, 100, 120), b, source, { from: "2001" }).observations).toEqual(o(2000, 80, 100, 120));
    const alone = preferNsi(o(2001, 104, 121), b, source, { alone: true, pct: 5 });
    expect(alone.observations).toEqual(o(2001, 104, 121));
    expect(alone.earlier).toBeUndefined();
  });
  it("counts blank death cells as zero, but not COVID-19 before it existed", () => {
    const row = (periods: string, label: string, Ages_COD: string, value: number) => ({ dims: { periods, Ages_COD, COD_ICD10ch: label }, value });
    const rows = [row("2019", "Total", "0", 5), row("2020", "Total", "0", 6), row("2020", "of which COVID-19 (U07.1-U07.2)", "1-4", 2), row("2021", "Total", "0", 4)];
    expect(deaths("covid", "-0-14")(rows)).toEqual([{ period: "2020", value: 2 }, { period: "2021", value: 0 }]);
    expect(deaths("total", "-0-14")(rows)).toHaveLength(3);
  });
  it("works out yearly growth from levels", () => {
    expect(yearlyGrowth([{ period: "2025-Q3", value: 200 }, { period: "2026-Q3", value: 204.4 }])).toEqual([{ period: "2026-Q3", value: 2.2 }]);
  });
  it("works out a share only for years both tables have", () => {
    const part = [{ period: "2024", value: 1 }, { period: "2025", value: 2 }, { period: "2026", value: 5 }];
    expect(percentOf(part, [{ period: "2024", value: 3 }, { period: "2025", value: 8 }], 1)).toEqual([{ period: "2024", value: 33.3 }, { period: "2025", value: 25 }]);
  });
  it("covers all 28 districts", () => {
    expect([...NSI_FIRST].filter((id) => id.startsWith("reg-gdp-bg"))).toHaveLength(28);
    expect([...NSI_FIRST].filter((id) => id.startsWith("pop-district-"))).toHaveLength(28);
    expect([...NSI_FIRST].filter((id) => id.startsWith("tour-district-"))).toHaveLength(56);
  });
});

describe("Infostat filters by label", () => {
  const form = `<form id="formDetail"><label>1<input type="checkbox" name="filters[A][]" value="1"> BG Total</label><label>2<input type="checkbox" name="filters[A][]" value="2"> VID Vidin</label><label><input type="checkbox" value="9" name="filters[B][]" /> <span>HICP</span></label></form>`;
  it("reads both label layouts", () => {
    expect(parseFilters(form, { A: /^BG / })).toEqual({ A: ["1"], B: ["9"] });
    expect(parseFilters(form, { B: /^HICP$/ })).toEqual({ A: ["1", "2"], B: ["9"] });
    expect(() => parseFilters(form, { A: /Sofia/ })).toThrow(/nothing in "A"/);
  });
});
