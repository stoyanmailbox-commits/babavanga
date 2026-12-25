import { describe, expect, it } from "vitest";
import { locales, type Locale } from "../src/lib/i18n";
import { maxHome } from "../src/lib/loan";
import { PAYROLL, shareBelow } from "../src/lib/pay";
import { DISTRICTS } from "../src/lib/regions";
import { districtCard, districtHash, generationCard, homeCard, householdCard, inflationCard, inviteCard, moneyCard, moneyHash, payCard, raiseCard, readDistrict, readMoney, retireCard, salaryCard, savingsCard, taxCard, wealthCard, type ResultCard } from "../src/lib/share";
import { balance, wrap } from "../src/lib/share-picture";
import { taxes } from "../src/lib/tax";
import { TOOLS, homeData, householdData, payData, wealthData, type ToolSlug } from "../src/lib/tools";
import { wealthRank } from "../src/lib/wealth";

/** Every word that leaves the page. */
const words = (c: ResultCard) => [c.title, c.over, c.big, c.line, c.text, c.hash, JSON.stringify(c.visual, (k, v) => (k === "share" || k === "value" ? undefined : v))].join(" ");
const real = { cash: -21.4, account: -20.9, deposit: 1.2 };

// amounts nobody would get by chance, put through the same sums as the tools
const PAY = 3217, INCOME = 4739, SAVED = 38713;
const make = (lang: Locale): Record<ToolSlug, ResultCard> => {
  const home = maxHome({ income: INCOME, debts: 0, savings: SAVED, rate: 2.5, years: 30 }, homeData().limits.now);
  return {
    pay: payCard(lang, Math.floor(shareBelow(payData(lang).points, PAY) * 100)),
    wealth: wealthCard(lang, wealthRank(wealthData(lang).ages[1], SAVED)),
    taxes: taxCard(lang, taxes(PAY, { taxed: 0.6, fuel: 30 }).rate),
    "net-salary": salaryCard(lang, PAYROLL),
    raise: raiseCard(lang, { real: 12.34, prices: 15.2, pay: 29.4, from: "2023-01" }),
    inflation: inflationCard(lang, { mine: 6.1, average: 4.2, years: 3, own: true }),
    "money-then": moneyCard(lang, { amount: 1000, lev: true, from: "2016-01", to: "2026-11" }, 1.6),
    savings: savingsCard(lang, { place: "cash", real, year: "2021" }),
    home: homeCard(lang, { years: home.home / (INCOME * 12), loan: home.loan / home.home }),
    retirement: retireCard(lang, { age: 64, after: 17.6 }),
    district: districtCard(lang, { code: "BG331", name: "Варна", metric: "заплати", at: 3, n: 28 }),
    household: householdCard(lang, Math.floor(shareBelow(householdData().points, (INCOME * 12) / 1.8) * 100)),
    generation: generationCard(lang, 0.531),
  };
};
// reading the data takes a while: once is enough
const made = { bg: make("bg"), en: make("en") };
const mine = (lang: Locale) => made[lang];

describe("what a shared result says", () => {
  it("has the headline of each tool", () => {
    const at = (lang: Locale, tool: ToolSlug) => [mine(lang)[tool].big, mine(lang)[tool].text];
    expect(payCard("bg", 87)).toMatchObject({ big: "87 от 100", text: "Получавам повече от 87 от 100 работещи в България. А вие?" });
    expect(payCard("en", 87)).toMatchObject({ big: "87 of 100", text: "I earn more than 87 of 100 workers in Bulgaria. And you?" });
    expect(taxCard("bg", 0.418)).toMatchObject({ big: "42%", visual: { parts: [{ text: "42%" }, { text: "58%" }] } });
    expect(salaryCard("bg", PAYROLL)).toMatchObject({ big: "77,6%", text: "77,6% от брутната заплата остават чисто (нето). А колко остава от вашата?" });
    expect(at("bg", "raise")).toEqual(["+12,3%", "Със заплатата си купувам с 12,3% повече в сравнение с януари 2023 г. А вие?"]);
    expect(at("en", "raise")).toEqual(["+12.3%", "My pay buys 12.3% more than in January 2023. And yours?"]);
    expect(at("bg", "inflation")).toEqual(["+6,1%", "Моята инфлация за 3 години е +6,1%, а средната е +4,2%. А вашата?"]);
    expect(at("bg", "savings")).toEqual(["−21,4%", "Парите, стояли вкъщи в брой от януари 2021 г. насам, днес купуват с 21,4% по-малко. А вашите?"]);
    expect(at("bg", "retirement")).toEqual(["На 64 години", "Най-рано мога да се пенсионирам на 64 години. А вие?"]);
    expect(at("bg", "district")).toEqual(["3-то място", "Варна е на 3-то място от 28 области по заплати. А вашата област?"]);
    expect(at("en", "district")[0]).toBe("3 of 28");
    expect(at("bg", "generation")[0]).toBe("53%");
    expect(moneyCard("bg", { amount: 1000, lev: true, from: "2016-01", to: "2026-11" }, 1.6)).toMatchObject({ over: "1000 лв. през януари 2016 г. са купували колкото", big: "€818", line: "през ноември 2026 г." });
  });
  it("answers for every tool, in both languages, with the tool's own question", () => {
    for (const lang of locales)
      for (const t of TOOLS)
        for (const c of [mine(lang)[t.slug], inviteCard(lang, t.slug)]) {
          expect(c.title).toBe(t.title[lang]);
          expect(c.big && c.line && c.text, t.slug).toBeTruthy();
          expect(words(c), t.slug).not.toMatch(/NaN|undefined|Infinity|НСИ|NSI|на ръка/);
        }
  });
  it("never carries an amount, except the sum in the tool about old money", () => {
    for (const lang of locales)
      for (const [tool, c] of Object.entries(mine(lang))) {
        if (tool === "money-then") continue;
        const plain = words(c).replace(/[\s  .,]/g, "");
        for (const secret of [PAY, INCOME, SAVED]) expect(plain, tool).not.toContain(String(secret));
        // the cap for contributions is a rule, not the reader's
        if (tool !== "net-salary") expect(plain, tool).not.toMatch(/€|лв|lev/);
        if (tool !== "district") expect(c.hash, tool).toBeUndefined();
      }
  });
  it("sends the question, not the example or a place among the lowest", () => {
    for (const c of [payCard("bg", null), payCard("bg", 9), householdCard("bg", 4), taxCard("bg", null), raiseCard("bg", null), homeCard("bg", null), retireCard("bg", null)]) expect(c.big).toMatch(/^\?/);
    expect(payCard("bg", 10).big).toBe("10 от 100");
  });
  it("words losses, gains and no change differently", () => {
    const raise = (v: number) => raiseCard("bg", { real: v, prices: 10, pay: 10 + v, from: "2023-01" });
    expect(raise(-4)).toMatchObject({ big: "−4,0%", tone: "bad", line: "Толкова по-малко мога да купя със заплатата си в сравнение с януари 2023 г." });
    expect(raise(4).tone).toBe("good");
    expect(raise(0.02)).toMatchObject({ big: "0,0%", tone: undefined });
    expect(raise(0.2).text).toContain("наравно");
    expect(inflationCard("bg", { mine: 5, average: 4, years: 1, own: true })).toMatchObject({ tone: "bad", line: "Толкова поскъпнаха моите покупки за 1 година" });
    expect(inflationCard("bg", { mine: -2, average: 4, years: 1, own: true })).toMatchObject({ tone: "good", line: "Толкова поевтиняха моите покупки за 1 година" });
    expect(savingsCard("bg", { place: "deposit", real, year: "2021" }).text).toContain("с 1,2% повече");
    expect(retireCard("bg", "now").big).toBe("Вече мога");
  });
});

describe("links that reopen a result", () => {
  const months = ["2016-01", "2020-05", "2025-12", "2026-01", "2026-11"];
  it("reads back what it wrote", () => {
    for (const s of [{ amount: 1000, lev: true, from: "2016-01", to: "2026-11" }, { amount: 12.5, lev: false, from: "2026-01", to: "2026-11" }]) expect(readMoney(`#${moneyHash(s)}`, months)).toEqual(s);
    const codes = Object.keys(DISTRICTS);
    for (const code of codes) expect(readDistrict(`#${districtHash(code)}`, codes)).toBe(code);
  });
  it("ignores bad values", () => {
    const good = { a: "1000", c: "lev", f: "2016-01", t: "2026-11" };
    const read = (x: Partial<typeof good>) => readMoney(`#${new URLSearchParams({ ...good, ...x })}`, months);
    expect(read({})).not.toBeNull();
    for (const x of [{ a: "" }, { a: "-5" }, { a: "0" }, { a: "1e9" }, { a: "Infinity" }, { a: "<b>1</b>" }, { a: "9".repeat(20) }, { c: "usd" }, { f: "1999-01" }, { t: "2026-13" }, { f: "2026-11", t: "2016-01" }, { f: "2016-01", t: "2016-01" }, { f: "2026-01", c: "lev" }]) expect(read(x), JSON.stringify(x)).toBeNull();
    for (const h of ["", "#", "#d=", "#d=BG999", "#d=__proto__", "#x=BG331", "#%E0%A4%A"]) {
      expect(readDistrict(h, ["BG331"])).toBeNull();
      expect(readMoney(h, months)).toBeNull();
    }
  });
});

describe("text on the picture", () => {
  const measure = (s: string) => s.length;
  it("wraps by words and breaks only what cannot fit", () => {
    expect(wrap("Колко са днес парите от тогава?", 14, measure)).toEqual(["Колко са днес", "парите от", "тогава?"]);
    expect(wrap("непротивоконституционствувателствувайте", 10, measure).every((l) => l.length <= 10)).toBe(true);
    expect(wrap("", 10, measure)).toEqual([]);
  });
  it("keeps years and sums in one piece", () => {
    expect(wrap("1000 лв. през януари 2016 г. са", 25, measure)).toEqual(["1000\u00a0лв. през януари", "2016\u00a0г. са"]);
    expect(wrap("доход в дома", 7, measure)).toEqual(["доход", "в\u00a0дома"]);
  });
  it("leaves no word alone on the last line", () => {
    expect(wrap("Къде съм със заплатата си?", 24, measure)).toEqual(["Къде съм със заплатата", "си?"]);
    expect(balance("Къде съм със заплатата си?", 24, measure)).toEqual(["Къде съм със", "заплатата си?"]);
  });
});
