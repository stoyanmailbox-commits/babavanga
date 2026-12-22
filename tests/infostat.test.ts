import { describe, expect, it } from "vitest";
import { infostatPeriod, parseFilters, parsePivot } from "../scripts/lib/infostat";
import { chainIndex, prevQuarter } from "../src/lib/chain";

const page = `<table class="pivot"><thead>
<tr><th class="pivot-corner" colspan="2" rowspan="3"></th><th class="pivot-col-header" data-field="Units" colspan="4">%</th></tr>
<tr><th class="pivot-col-header" data-field="periods1" colspan="2">2025<sup>4</sup></th><th class="pivot-col-header" data-field="periods1" colspan="2">2026</th></tr>
<tr><th class="pivot-col-header" data-field="periods">I</th><th class="pivot-col-header" data-field="periods">II</th><th class="pivot-col-header" data-field="periods">I</th><th class="pivot-col-header" data-field="periods">II</th></tr></thead>
<tr><th class="pivot-row-header" data-field="City" rowspan="2">Sofia</th><th class="pivot-row-header" data-field="Type" rowspan="1">New</th><td>1.5</td><td>..</td><td>-3</td><td></td></tr>
<tr><th class="pivot-row-header" data-field="Type" rowspan="1">Existing</th><td>5</td><td>6</td><td>7</td><td>/</td></tr>
<tr><th class="pivot-row-header" data-field="City" rowspan="2">Ruse</th><th class="pivot-row-header" data-field="Type" rowspan="1">New</th><td>8</td><td>9</td><td>10</td><td>11</td></tr>
</table>`;

describe("Infostat", () => {
  it("flattens the pivot table across spans and skips non-numbers", () => {
    const r = parsePivot(page);
    expect(r).toHaveLength(9);
    expect(r[1]).toEqual({ dims: { Units: "%", periods1: "2026", periods: "I", City: "Sofia", Type: "New" }, value: -3 });
    expect(r.find((x) => x.value === 5)!.dims).toMatchObject({ City: "Sofia", Type: "Existing", periods1: "2025" });
    expect(r.find((x) => x.value === 11)!.dims).toMatchObject({ City: "Ruse", Type: "New" });
  });

  it("refuses a row whose width does not match the header", () => {
    expect(() => parsePivot(page.replace("<td>10</td>", ""))).toThrow(/expected 4/);
  });

  it("collects selectable filters only", () => {
    const f = parseFilters(`<form id="formDetail"><input type="checkbox" value="1" name="filters[A][]" disabled><input type="checkbox" value="2" name="filters[A][]" /><input type="hidden" name="filters[post]" value="1"></form>`);
    expect(f).toEqual({ A: ["2"] });
    expect(() => parseFilters("<html>503</html>")).toThrow(/no Infostat form/);
  });

  it("builds periods", () => {
    expect(infostatPeriod({ periods1: "2026", periods: "II" })).toBe("2026-Q2");
    expect(infostatPeriod({ periods: "2014" })).toBe("2014");
    expect(infostatPeriod({ periods: "2026IX" })).toBe("2026-09");
    expect(infostatPeriod({ periods: "2025", periods_name: "fourth quarter" })).toBe("2025-Q4");
    expect(() => infostatPeriod({ periods: "2026", periods_name: "spring" })).toThrow();
  });
});

describe("chainIndex", () => {
  it("chains quarterly changes and scales to the base year", () => {
    const c = ["2025-Q1", "2025-Q2", "2025-Q3", "2025-Q4", "2026-Q1"].map((period, i) => ({ period, value: i === 4 ? 10 : 0 }));
    const r = chainIndex(c, "2025");
    expect(r[0]).toEqual({ period: "2024-Q4", value: 100 });
    expect(r.at(-1)!.value).toBeCloseTo(110);
  });
  it("starts again after a gap and steps over new year", () => {
    expect(prevQuarter("2025-Q1")).toBe("2024-Q4");
    const c = ["2023-Q1", "2025-Q1", "2025-Q2", "2025-Q3", "2025-Q4"].map((period) => ({ period, value: 0 }));
    expect(chainIndex(c, "2025")[0].period).toBe("2024-Q4");
  });
});
