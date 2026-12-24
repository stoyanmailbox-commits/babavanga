/**
 * Several models, one outlook: an equal-weight pool of simulated paths, scored as
 * a pool, then cut into named scenarios with probabilities.
 *
 * Equal weights on purpose. Weights fitted to a dozen past dates are mostly noise,
 * and the simple average has proven hard to beat (Hyndman & Athanasopoulos,
 * "Forecasting: Principles and Practice", on forecast combinations).
 */
import { nextPeriod, quantile, type Forecast, type ForecastPoint, type Freq, type Obs } from "./forecast";
import { weightedSample, type Paths } from "./panel";

export type MemberId = "trend" | "drivers" | "europe" | "euroarea";
export type Member = { id: MemberId; now: Paths | null; /** paths as they would have been simulated from the first `end` observations */ at: (end: number) => Paths | null };

/** How a change over the horizon is measured: % of the latest value, or percentage points. */
export type Measure = "pct" | "pp";
export type ScenarioDef = { id: string; /** upper bound of the change; the last scenario has none */ below?: number };
export type Scenario = { id: string; from?: number; to?: number; p: number; /** typical change if this scenario happens */ median: number };

export type Score = { mae: number; coverage80: number; /** average error of the whole distribution, lower is better */ crps: number };
export type Outlook = {
  measure: Measure;
  /** end of the horizon */
  period: string;
  scenarios: Scenario[];
  /** id of the most probable scenario */
  likely: string;
  change: { p10: number; p50: number; p90: number };
  members: { id: MemberId; change: number; p10: number; p90: number; mae: number }[];
  /** past record at `origins` dates, against simply repeating the past (see `naive`) */
  origins: number;
  score: Score;
  naiveMae: number;
};

/** House prices: fall, standstill, then growth below or above last year's pace (`pace`, %). When that pace is itself low, plain bounds. */
export const houseScenarios = (pace: number): ScenarioDef[] => [
  { id: "fall", below: -2 },
  { id: "still", below: 2 },
  ...(pace >= 5 ? [{ id: "slower", below: pace }, { id: "pace" }] : [{ id: "moderate", below: 5 }, { id: "strong" }]),
];
export const RATE_SCENARIOS: ScenarioDef[] = [{ id: "lower", below: -0.15 }, { id: "same", below: 0.15 }, { id: "higher", below: 0.75 }, { id: "sharp" }];

export function scenarios(changes: number[], defs: ScenarioDef[]): Scenario[] {
  const sorted = [...changes].sort((a, b) => a - b);
  let from: number | undefined;
  return defs.map((d) => {
    const inside = sorted.filter((v) => (from === undefined || v >= from) && (d.below === undefined || v < d.below));
    const s: Scenario = { id: d.id, from, to: d.below, p: inside.length / sorted.length, median: inside.length ? quantile(inside, 0.5) : ((from ?? d.below!) + (d.below ?? from!)) / 2 };
    from = d.below;
    return s;
  });
}

/** Each scenario's chance as "so many out of 100", by id. Rounded so that together they make exactly 100. */
export function outOf100(all: Scenario[]): Record<string, number> {
  const total = all.reduce((a, s) => a + s.p, 0) || 1;
  const exact = all.map((s) => ({ id: s.id, v: (s.p / total) * 100 }));
  const out = Object.fromEntries(exact.map((e) => [e.id, Math.floor(e.v)]));
  const left = 100 - Object.values(out).reduce((a, b) => a + b, 0);
  [...exact].sort((a, b) => (b.v % 1) - (a.v % 1)).slice(0, left).forEach((e) => out[e.id]++);
  return out;
}

/** Continuous ranked probability score of a sorted sample. */
export function crps(sorted: number[], actual: number): number {
  const n = sorted.length;
  let abs = 0, spread = 0;
  sorted.forEach((v, i) => {
    abs += Math.abs(v - actual);
    spread += (2 * (i + 1) - n - 1) * v;
  });
  return abs / n - spread / (n * n);
}

/** The same number of values from each member, so each has an equal say however many it simulated. */
const POOL_N = 1000;
const column = (members: Paths[], k: number) =>
  members.flatMap((m) => weightedSample(m.map((p) => p[k]), m.map(() => 1), POOL_N)).sort((a, b) => a - b);

/** Stretches a sorted sample around its median (in % for levels, in points for rates). */
function widen(sorted: number[], by: number, measure: Measure): number[] {
  if (by === 1) return sorted;
  const mid = quantile(sorted, 0.5);
  return sorted.map((v) => (measure === "pct" ? mid * Math.pow(v / mid, by) : Math.max(0, mid + (v - mid) * by)));
}

export function pool(
  obs: Obs[],
  freq: Freq,
  members: Member[],
  opts: { measure: Measure; scenarios: ScenarioDef[]; origins: number[]; /** benchmark: value a year after observation number `end - 1` */ naive: (end: number) => number },
): { forecast: Forecast; outlook: Outlook } | null {
  const live = members.filter((m): m is Member & { now: Paths } => m.now !== null);
  if (live.length < 2) return null;
  const h = live[0].now[0].length;
  const last = obs.at(-1)!;
  const change = (v: number, base: number) => (opts.measure === "pct" ? (v / base - 1) * 100 : v - base);

  // past record: every member must have had a forecast, so all are judged on the same dates
  const tests = opts.origins.flatMap((end) => {
    const paths = live.map((m) => m.at(end));
    return paths.every((x): x is Paths => x !== null) ? [{ end, base: obs[end - 1].value, actual: obs[end + h - 1].value, paths }] : [];
  });
  if (tests.length < 3) return null;
  const avg = (f: (t: (typeof tests)[number]) => number) => tests.reduce((a, t) => a + f(t), 0) / tests.length;
  // widen the band until the past 80% band held at least 75% of outcomes, as for every other forecast
  const raw = new Map(tests.map((t) => [t, column(t.paths, h - 1)]));
  const covered = (c: number[], actual: number) => actual >= quantile(c, 0.1) && actual <= quantile(c, 0.9);
  const widths = [1, 1.25, 1.5, 1.8, 2.2, 2.7];
  const width = widths.find((w) => avg((t) => (covered(widen(raw.get(t)!, w, opts.measure), t.actual) ? 1 : 0)) >= 0.75) ?? widths.at(-1)!;
  const past = new Map(tests.map((t) => [t, widen(raw.get(t)!, width, opts.measure)]));
  const miss = (t: (typeof tests)[number], v: number) => Math.abs(change(v, t.base) - change(t.actual, t.base));

  let p = last.period;
  const points: ForecastPoint[] = Array.from({ length: h }, (_, k) => {
    p = nextPeriod(p, freq);
    const c = widen(column(live.map((m) => m.now), k), width, opts.measure);
    return { period: p, p10: quantile(c, 0.1), p25: quantile(c, 0.25), p50: quantile(c, 0.5), p75: quantile(c, 0.75), p90: quantile(c, 0.9) };
  });

  const end = widen(column(live.map((m) => m.now), h - 1), width, opts.measure).map((v) => change(v, last.value));
  const cuts = scenarios(end, opts.scenarios);
  const outlook: Outlook = {
    measure: opts.measure,
    period: points.at(-1)!.period,
    scenarios: cuts,
    likely: cuts.reduce((a, b) => (b.p > a.p ? b : a)).id,
    change: { p10: quantile(end, 0.1), p50: quantile(end, 0.5), p90: quantile(end, 0.9) },
    members: live.map((m, i) => {
      const c = column([m.now], h - 1).map((v) => change(v, last.value));
      return { id: m.id, change: quantile(c, 0.5), p10: quantile(c, 0.1), p90: quantile(c, 0.9), mae: avg((t) => miss(t, quantile(column([t.paths[i]], h - 1), 0.5))) };
    }),
    origins: tests.length,
    score: {
      mae: avg((t) => miss(t, quantile(past.get(t)!, 0.5))),
      coverage80: avg((t) => (covered(past.get(t)!, t.actual) ? 1 : 0)),
      crps: avg((t) => crps(past.get(t)!.map((v) => change(v, t.base)), change(t.actual, t.base))),
    },
    naiveMae: avg((t) => miss(t, opts.naive(t.end))),
  };
  const final = points.at(-1)!.p50;
  return {
    outlook,
    forecast: {
      method: `equal-weight pool of ${live.length} models: ${live.map((m) => m.id).join(", ")}; band scale ${width}`,
      horizon: h,
      points,
      probUp: end.filter((v) => v > 0).length / end.length,
      medianChangePct: (final / last.value - 1) * 100,
      backtest: {
        origins: tests.length,
        mape: avg((t) => Math.abs(quantile(past.get(t)!, 0.5) / t.actual - 1) * 100),
        coverage80: outlook.score.coverage80,
        mae: avg((t) => Math.abs(quantile(past.get(t)!, 0.5) - t.actual)),
      },
    },
  };
}
