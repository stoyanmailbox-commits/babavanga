import { describe, expect, it } from "vitest";
import { periodWords } from "../src/lib/format";
import { europeData } from "../src/lib/tools";

describe("plain words", () => {
  it("writes periods out in full", () => {
    expect([periodWords("2026-09", "bg"), periodWords("2026-Q3", "bg"), periodWords("2025", "bg")]).toEqual(["септември 2026 г.", "третото тримесечие на 2026 г.", "2025 г."]);
    expect([periodWords("2026-09", "en"), periodWords("2026-Q3", "en"), periodWords("2025", "en")]).toEqual(["September 2026", "the third quarter of 2026", "2025"]);
  });
  // the pay tool says "most things cost more abroad"
  it("finds nearly every EU country dearer than Bulgaria", () => {
    const { countries } = europeData();
    expect(countries.filter((c) => c.worth < 1).length).toBeGreaterThan(countries.length * 0.9);
  });
});
