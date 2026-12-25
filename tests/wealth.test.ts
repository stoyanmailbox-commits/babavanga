import { describe, expect, it } from "vitest";
import { amount, combine, owners, parseFiling, sameName } from "../scripts/declarations/parse";
import { decares, estateValue, flatPrice, share, vehicleValue } from "../scripts/declarations/value";
import { valueAt } from "../src/lib/pay";
import { wealthData, wealthSources } from "../src/lib/tools";
import { countBelow, monthsToCatch, netWorth, squareWorth, wealthRank } from "../src/lib/wealth";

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
    expect(d.groups.mp.all).toHaveLength(240);
    expect(d.groups.mayor.all.length).toBeGreaterThan(280);
    for (const g of Object.values(d.groups)) for (const v of [g.all, g.money]) {
      expect(v).toEqual([...v].sort((a, b) => a - b));
      expect(v.at(-1)).toBeLessThan(2e7);
    }
    for (const p of d.people) {
      expect(p.own.money, p.name).toBeLessThanOrEqual(p.familyMoney);
      expect(Number.isFinite(netWorth(p.own)), p.name).toBe(true);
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
  const HEADS: Record<string, string[]> = {
    "1": ["Ном.", "Вид на имота", "Местонахождение", "Община", "Площ кв.м.", "Разгъната", "Година на придобиване", "Име: собствено", "ЕГН", "Идеална част", "Цена на придобиване /лева/"],
    "2": ["Ном.", "Вид на имота", "Местонахождение", "Община", "Площ кв.м.", "Разгъната", "Име: собствено"],
    "5": ["Ном.", "Размер на средствата", "Вид на валутата", "Равностойност в лв.", "Име: собствено"],
    "7": ["Ном.", "Вид  на задължението", "Размер на задължението", "Вид на валутата", "Равностойност в лв.", "Име: собствено"],
  };
  const table = (n: string, rows: string[][]) => `<Table Num="${n}" Declared="True">${rows.map((r, i) => `<Row Num="${i + 1}">${HEADS[n].map((h, k) => `<Cell Num="${k + 1}"${i ? "" : ` Description="${h}"`}${r[k] ? `>${r[k]}</Cell>` : " />"}`).join("")}</Row>`).join("")}</Table>`;
  const filing = (type: string, date: string, body: string) => parseFiling(`<PublicPerson><ExportVersion>C1</ExportVersion><Personal><Name>Иван Петров Стоев</Name></Personal><DeclarationData><EntryDate>${date}</EntryDate><DeclarationType>${type}</DeclarationType></DeclarationData>${body}</PublicPerson>`)!;
  const flat = (area: string, who: string, part: string) => ["1", "апартамент", "Русе", "Русе", area, area, "2005", who, "", part, "0"];
  const RUSE = flatPrice("Русе", "гр. Русе")!;

  it("adds up money, converts lev, takes out loans and ignores card limits", () => {
    const f = filing("Entry", "15.05.2026", table("5", [["1", "195583", "BGN", "", "Иван Петров Стоев"], ["2", "BG00TEST00000000000000", "EUR", "195583", "Иван Петров Стоев"], ["3", "500", "EUR", "", "Мария Иванова Стоева"]]) + table("7", [["1", "ипотечен кредит", "9999", "EUR", "", "Иван Петров Стоев"], ["2", "кредитна карта", "5000", "EUR", "", "Иван Петров Стоев"]]));
    expect(combine([f])).toMatchObject({ own: { money: 200_000, debts: 9999 }, family: { money: 200_500 }, date: "2026-05-15" });
  });
  it("keeps what an older full filing lists, adds purchases and takes out sales", () => {
    const full = filing("Entry", "10.12.2023", table("1", [flat("100", "Иван Петров Стоев", "1/1"), flat("60", "Иван Петров Стоев", "1/2")]));
    const later = filing("Annualy", "10.05.2026", table("1", [flat("40", "Иван Петров Стоев", "1/1")]) + table("2", [["1", "апартамент", "Русе", "Русе", "100", "100", "Иван Петров Стоев"]]));
    const d = combine([full, later]);
    expect(d.own.home).toBe(Math.round((70 * RUSE) / 1000) * 1000);
    expect(d.since).toBe("2023-12-10");
    // the same list repeated is not counted twice
    expect(combine([full, { ...full, type: "Annualy", date: "2025-05-01" }]).own.home).toBe(combine([full]).own.home);
    expect(combine([later]).since).toBeNull();
    // the forms up to 2017 list everything every year
    expect(combine([{ ...full, type: "Annualy", whole: true, date: "2016-05-01" }]).since).toBe("2016-05-01");
  });
  it("splits a couple's joint property in half, however often it is filed", () => {
    const once = combine([filing("Entry", "10.12.2025", table("1", [flat("100", "Мария Иванова Стоева", "СИО")]))]);
    const twice = combine([filing("Entry", "10.12.2025", table("1", [flat("100", "Мария Иванова Стоева", "СИО"), flat("100", "Иван Петров Стоев", "СИО")]))]);
    for (const d of [once, twice]) expect([d.own.home, d.family.home]).toEqual([RUSE * 50, RUSE * 100]);
    expect(owners("Иван и Мария Стоеви", "Иван Петров Стоев")).toEqual({ mine: true, people: 2 });
  });
  it("reads shares and areas however they are typed", () => {
    expect(["1/2", "1 / 4", "50%", "0,5%", "100", "1/3 от 1/4", "СИО", "", "1/2 - 1/2", "33.77/752"].map((s) => Number(share(s).toFixed(4)))).toEqual([0.5, 0.25, 0.5, 0.005, 1, 0.0833, 0.5, 1, 0.5, 0.0449]);
    expect([decares("3,823"), decares("1939"), decares("802"), decares("802", true)]).toEqual([3.823, 1.939, 802, 0.802]);
  });
  it("values property by area and place, never below the price paid", () => {
    const e = { kind: "апартамент", place: "гр. София", municipality: "София-град (Столична)", area: "100", built: "100", paid: 0, farm: false };
    expect(estateValue(e)).toBe(flatPrice("Столична", "София")! * 100);
    expect(estateValue({ ...e, paid: 400_000 })).toBe(400_000);
    expect(estateValue({ ...e, paid: 40_000_000 })).toBe(estateValue(e));
    expect(estateValue({ ...e, municipality: "ЧУЖБИНА", paid: 90_000 })).toBe(90_000);
    expect(estateValue({ ...e, kind: "право на ползване" })).toBe(0);
    expect(flatPrice("Видин", "с. Дунавци")).toBe(flatPrice("Видин", "Видин")! / 2);
    expect(vehicleValue(10_000, 2024, 2026)).toBeCloseTo(7225);
  });
});
