import { describe, expect, it } from "vitest";
import { amount, parseDeclaration, sameName } from "../scripts/declarations/parse";
import { valueAt } from "../src/lib/pay";
import { wealthData, wealthSources } from "../src/lib/tools";
import { countBelow, monthsToCatch, squareWorth, wealthRank } from "../src/lib/wealth";

const d = wealthData("bg");

describe("wealth by age", () => {
  it("keeps every age rising from the lowest to the highest", () => {
    for (const p of d.ages) for (let i = 1; i < p.length; i++) expect(p[i].value).toBeGreaterThan(p[i - 1].value);
  });
  it("peaks in the last working years and is lowest for the young", () => {
    const m = d.medians;
    expect(Math.min(...m)).toBe(m[0]);
    expect([2, 3]).toContain(m.indexOf(Math.max(...m)));
  });
  it("puts the median person at half and debts at the bottom", () => {
    expect(Math.abs(wealthRank(d.ages[2], valueAt(d.ages[2], 0.5)) - 50)).toBeLessThanOrEqual(1);
    expect(wealthRank(d.ages[2], -5000)).toBe(0);
    expect(wealthRank(d.ages[2], 5e7)).toBe(99);
  });
  it("comes within a quarter of the surveyed medians when tried on the surveyed countries", () => {
    expect(wealthSources().off).toBeLessThan(25);
  });
});

describe("next to the politicians", () => {
  it("has a full parliament and no absurd sums", () => {
    expect(d.groups.mp).toHaveLength(240);
    expect(d.groups.mayor.length).toBeGreaterThan(280);
    for (const g of Object.values(d.groups)) {
      expect(g).toEqual([...g].sort((a, b) => a - b));
      expect(g.at(-1)).toBeLessThan(1e7);
    }
    for (const p of d.people) {
      expect(p.own, p.name).toBeLessThanOrEqual(p.family);
      expect(p.date, p.name).toMatch(/^2026-\d\d-\d\d$/);
      expect(p.url).toMatch(/^https:\/\/register\.accbg\.bg\/2026\/[\w-]+\.xml$/);
    }
  });
  it("counts, piles and waits", () => {
    expect(countBelow([0, 0, 5, 10], 5)).toBe(2);
    expect(squareWorth(289_022)).toBe(5000);
    expect(monthsToCatch(100, 1000, 100)).toBe(9);
    expect(monthsToCatch(1000, 100, 0)).toBe(0);
    expect(monthsToCatch(0, 100, 0)).toBe(Infinity);
  });
});

describe("reading a declaration", () => {
  it("reads amounts however they are typed", () => {
    expect(["1032931", "10 000", "10.100.", "85239.41", "85239,41", "98000 - дебитна карта", "16.28"].map(amount)).toEqual([1032931, 10000, 10100, 85239.41, 85239.41, 98000, 16.28]);
    expect(amount("BG00TEST00000000000000")).toBeNull();
    expect(amount("Банка Шумен")).toBeNull();
  });
  it("tells the official from the family, typing slips and all", () => {
    expect(sameName("ИванПетров Стоев", "Иван Петров Стоев")).toBe(true);
    expect(sameName("Ивн Петров Стоев (депозит)", "Иван Петров Стоев")).toBe(true);
    expect(sameName("Мария Иванова Стоева", "Иван Петров Стоев")).toBe(false);
    expect(sameName("Петър Иванов Стоев", "Иван Петров Стоев")).toBe(false);
  });
  it("adds up money, converts lev and leaves debts out", () => {
    const table = (n: string, rows: string[][]) => `<Table Num="${n}" Declared="True">${rows.map((r, i) => `<Row Num="${i + 1}">${["Ном.", "Размер на средствата", "Вид на валутата", "Равностойност в лв.", "Име: собствено"].map((h, k) => `<Cell Num="${k + 1}"${i ? "" : ` Description="${h}"`}${r[k] ? `>${r[k]}</Cell>` : " />"}`).join("")}</Row>`).join("")}</Table>`;
    const xml = `<PublicPerson><ExportVersion>C1</ExportVersion><Personal><Name>Иван Петров Стоев</Name></Personal><DeclarationData><EntryDate>15.05.2026</EntryDate><DeclarationType>Annualy</DeclarationType></DeclarationData>${table("5", [["1", "195583", "BGN", "", "Иван Петров Стоев"], ["2", "BG00TEST00000000000000", "EUR", "195583", "Иван Петров Стоев"], ["3", "500", "EUR", "", "Мария Иванова Стоева"]])}${table("7", [["1", "9999", "EUR", "", "Иван Петров Стоев"]])}</PublicPerson>`;
    expect(parseDeclaration(xml)).toMatchObject({ own: 200_000, family: 200_500, date: "2026-05-15" });
  });
});
