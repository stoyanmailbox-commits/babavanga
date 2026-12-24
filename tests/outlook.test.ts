import { describe, expect, it } from "vitest";
import { nextPeriod, type Obs } from "../src/lib/forecast";
import { crps, houseScenarios, outOf100, pool, RATE_SCENARIOS, scenarios, type Member } from "../src/lib/outlook";
import { housingEpisodes, housingPaths, ratePaths, weightedSample, type HousingPanel, type RatesPanel } from "../src/lib/panel";

const run = (start: string, f: "M" | "Q", n: number, v: (i: number) => number): Obs[] => {
  let p = start;
  return Array.from({ length: n }, (_, i) => {
    const o = { period: p, value: v(i) };
    p = nextPeriod(p, f);
    return o;
  });
};
const rec = (o: Obs[]) => Object.fromEntries(o.map((x) => [x.period, x.value]));
const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const q10 = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 10)];

describe("scenarios", () => {
  it("covers every outcome exactly once", () => {
    const s = scenarios([-10, -2, 0, 2, 5, 15, 20], houseScenarios(15));
    expect(s.map((x) => x.id)).toEqual(["fall", "still", "slower", "pace"]);
    expect(s.map((x) => Math.round(x.p * 7))).toEqual([1, 2, 2, 2]);
    expect(s.reduce((a, x) => a + x.p, 0)).toBeCloseTo(1, 10);
  });
  it("does not call growth 'slower than last year' when last year was flat", () => {
    expect(houseScenarios(1).map((x) => x.id)).toEqual(["fall", "still", "moderate", "strong"]);
  });
});

describe("outOf100", () => {
  const of = (...ps: number[]) => ps.map((p, i) => ({ id: `s${i}`, p, median: 0 }));
  it("adds up to 100 where plain rounding would give 101", () => {
    const ps = [0.156, 0.376, 0.335, 0.134];
    expect(ps.reduce((a, p) => a + Math.round(p * 100), 0)).toBe(101);
    expect(Object.values(outOf100(of(...ps)))).toEqual([16, 38, 33, 13]);
  });
  it("keeps certain and impossible scenarios as they are", () => {
    expect(Object.values(outOf100(of(0, 1)))).toEqual([0, 100]);
  });
});

describe("weightedSample and crps", () => {
  it("follows the weights", () => {
    expect(weightedSample([1, 2], [3, 1], 4)).toEqual([1, 1, 1, 2]);
  });
  it("is the absolute error for a single value and rewards honest spread", () => {
    expect(crps([3], 5)).toBe(2);
    expect(crps([2, 3, 4], 5)).toBeLessThan(crps([3, 3, 3], 5));
  });
});

/** Markets where falling sales are followed by either normal growth or a slump, and rising sales by normal growth. */
function market(): HousingPanel {
  const prices: HousingPanel["prices"] = {}, sales: HousingPanel["sales"] = {};
  for (let c = 0; c < 12; c++) {
    const slump = c % 4 === 0;
    let v = 100;
    prices[`C${c}`] = rec(run("2008-Q1", "Q", 60, (i) => (v *= slump && i % 20 >= 12 && i % 20 < 16 ? 0.96 : 1.015 + 0.002 * Math.sin(i + c))));
    sales[`C${c}`] = rec(run("2009-Q1", "Q", 52, (i) => ((i + 4) % 20 >= 8 && (i + 4) % 20 < 12 ? -25 : 5)));
  }
  return { fetchedAt: "", prices, sales };
}

describe("housingPaths", () => {
  const panel = market();
  const price = run("2019-Q1", "Q", 20, (i) => 100 * 1.015 ** i);
  const at = (s: number) => housingPaths(panel, price, [{ period: price.at(-1)!.period, value: s }])!.map((p) => p[3] / price.at(-1)!.value - 1);
  it("sees more downside when sales are falling", () => {
    expect(q10(at(-25))).toBeLessThan(q10(at(5)) - 0.03);
  });
  it("uses only outcomes known at the date", () => {
    const early = price.map((o, i) => ({ ...o, period: nextPeriod("2005-Q1", "Q", i) }));
    expect(housingPaths(panel, early.slice(0, 18), [])).toBeNull(); // 2009-Q2: no year-later outcomes yet
  });
  it("summarises comparable episodes", () => {
    const e = housingEpisodes(panel, 0, 10);
    expect(e.n).toBeGreaterThan(20);
    expect(e.fell).toBeGreaterThan(0.1);
    expect(e.fell).toBeLessThan(0.5);
  });
});

describe("ratePaths", () => {
  const euribor = rec(run("2005-01", "M", 180, (i) => 2 + 1.5 * Math.sin(i / 15)));
  const expected = Object.fromEntries(Object.keys(euribor).map((m) => [m, (euribor[nextPeriod(m, "M", 12)] ?? euribor[m]) - euribor[m]]));
  const mortgage = Object.fromEntries(["AA", "BB", "CC"].map((g, k) => [g, Object.fromEntries(Object.entries(euribor).map(([m, v]) => [m, v + 1 + k * 0.2]))]));
  const panel: RatesPanel = { fetchedAt: "", mortgage, euribor, expected, policy: [] };
  it("rises when markets expect higher short rates and falls when they expect lower", () => {
    const go = (end: string) => {
      const o = Object.entries(euribor).filter(([m]) => m <= end).map(([period, v]) => ({ period, value: v + 1 }));
      return median(ratePaths(panel, o)!.map((p) => p[11])) - o.at(-1)!.value;
    };
    const months = Object.keys(euribor).filter((m) => m >= "2013-01" && m <= "2018-01");
    expect(go(months.reduce((a, b) => (expected[b] > expected[a] ? b : a)))).toBeGreaterThan(0.5);
    expect(go(months.reduce((a, b) => (expected[b] < expected[a] ? b : a)))).toBeLessThan(-0.5);
  });
});

describe("pool", () => {
  const obs = run("2000-01", "M", 120, () => 2);
  const flat = (v: number) => Array.from({ length: 50 }, (_, i) => Array(12).fill(v + (i - 25) / 1000) as number[]);
  const m = (id: Member["id"], v: number, n = 1): Member => ({ id, now: Array(n).fill(flat(v)).flat(), at: () => flat(v) });
  const opts = { measure: "pp" as const, scenarios: RATE_SCENARIOS, origins: [100, 90, 80, 70], naive: () => 2 };
  it("gives each model an equal say, however many paths it simulated", () => {
    const r = pool(obs, "M", [m("trend", 2, 40), m("euroarea", 3)], opts)!;
    const p = Object.fromEntries(r.outlook.scenarios.map((s) => [s.id, s.p]));
    expect(p.same).toBeCloseTo(0.5, 2);
    expect(p.sharp).toBeCloseTo(0.5, 2);
  });
  it("scores the pool itself, not its best member", () => {
    const r = pool(obs, "M", [m("trend", 2), m("euroarea", 3)], opts)!;
    expect(r.outlook.members[0].mae).toBeLessThan(0.01);
    expect(r.outlook.score.mae).toBeGreaterThan(0.3);
    expect(r.outlook.naiveMae).toBe(0);
    expect(r.forecast.backtest!.mae).toBeCloseTo(r.outlook.score.mae, 6);
  });
  it("needs at least two models", () => {
    expect(pool(obs, "M", [m("trend", 2), { id: "euroarea", now: null, at: () => null }], opts)).toBeNull();
  });
});
