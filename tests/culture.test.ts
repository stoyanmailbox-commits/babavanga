import { describe, expect, it } from "vitest";
import { yearly } from "../scripts/ingest/adapters/culture";

const rows = (years: number[]) => years.map((y) => ({ dims: { periods: String(y), kind: "a" }, value: y }));
const range = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

describe("yearly culture tables", () => {
  it("drops the odd early years and sorts the rest", () => {
    const obs = yearly(rows([2003, ...range(2006, 12).reverse()]), (d) => d.kind === "a", "2006");
    expect(obs[0].period).toBe("2006");
    expect(obs.at(-1)!.period).toBe("2017");
    expect(obs).toHaveLength(12);
  });
  it("refuses a missing or doubled year", () => {
    expect(() => yearly(rows(range(2006, 14).filter((y) => y !== 2010)), () => true, "2006")).toThrow("expected 2010");
    expect(() => yearly(rows([...range(2006, 12), 2008]), () => true, "2006")).toThrow("expected 2009");
  });
});
