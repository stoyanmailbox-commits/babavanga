/**
 * babavanga forecasting engine.
 *
 * Deliberately simple, transparent statistics (no black box):
 *  - work on log values for positive series (growth is multiplicative);
 *  - optional seasonal adjustment (classical, multiplicative) for monthly/quarterly data;
 *  - two models: damped-trend Holt (ETS A,Ad,N) and random walk with drift;
 *  - an equal-weight ensemble of their point forecasts;
 *  - uncertainty from simulation: bootstrapped one-step residuals propagated
 *    through the damped-trend model, giving a fan of possible paths;
 *  - a rolling-origin backtest so the site can say how wrong the model has been.
 *
 * Output is quantile bands (10/25/50/75/90) plus the probability that the value
 * ends the horizon above the latest observation.
 */

export type Obs = { period: string; value: number };
export type Freq = "M" | "Q" | "A";

export type ForecastPoint = {
  period: string;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
};

export type IndicatorSummary = {
  /** "variables": other statistics improved past forecasts. "bias": they did not, but the trend's usual miss was worth correcting. */
  kind: "variables" | "bias";
  /** how many variables were weighed */
  count: number;
  /** 0–1: how much of the indicators' correction is applied, learned from past performance */
  weight: number;
  /** shift of the year-ahead forecast against trend alone, % (or units, for series that cross zero) */
  effect: number;
  /** typical past miss of the trend model alone, same dates, for comparison */
  trendMape: number;
  trendMae: number;
  /** strongest variables now, with their share of the shift; "self" = the series' own recent path, "bias" = the trend's usual miss */
  top: { id: string; effect: number }[];
};

/** Correction to the end of the horizon (log scale for positive series), now and at past origins. */
export type Tilt = { now: number; at: (end: number) => number };

export type Forecast = {
  method: string;
  horizon: number;
  points: ForecastPoint[];
  /** P(value at end of horizon > latest observation) */
  probUp: number;
  /** median % change from latest observation to end of horizon */
  medianChangePct: number;
  backtest: { origins: number; mape: number; coverage80: number; mae?: number } | null;
  /** what other variables said, when they earned a say (see indicators.ts) */
  indicators?: IndicatorSummary;
  /** periods left out of the model as likely source errors (still shown as published) */
  ignored?: string[];
  /** simulated value paths (only with keepPaths; never written to disk) */
  samples?: number[][];
  /** band width chosen by calibration (only with keepPaths; never written to disk) */
  scale?: number;
};

export const periodsPerYear = (f: Freq) => (f === "M" ? 12 : f === "Q" ? 4 : 1);

/** Advance a period label: 2025-11 (M), 2025-Q3 (Q), 2025 (A). */
export function nextPeriod(p: string, f: Freq, steps = 1): string {
  if (f === "A") return String(Number(p) + steps);
  if (f === "Q") {
    const [y, q] = p.split("-Q").map(Number);
    const i = y * 4 + (q - 1) + steps;
    return `${Math.floor(i / 4)}-Q${(i % 4) + 1}`;
  }
  const [y, m] = p.split("-").map(Number);
  const i = y * 12 + (m - 1) + steps;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}

/** Deterministic PRNG (mulberry32) so builds are reproducible. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function quantile(sorted: number[], q: number) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Multiplicative seasonal factors via centred moving average; null if weak. */
/** Ratio of each value to its centred moving average (null near the edges). */
function seasonalRatios(y: number[], s: number): (number | null)[] {
  const h = Math.ceil(s / 2);
  return y.map((v, i) => {
    if (i < h || i >= y.length - h) return null;
    let sum: number;
    if (s % 2 === 0) {
      sum = 0.5 * y[i - s / 2] + 0.5 * y[i + s / 2];
      for (let j = i - s / 2 + 1; j < i + s / 2; j++) sum += y[j];
    } else {
      sum = 0;
      for (let j = i - (s - 1) / 2; j <= i + (s - 1) / 2; j++) sum += y[j];
    }
    return v / (sum / s);
  });
}

/** Normalised seasonal factors from the ratios within [from, to). */
function factorsIn(r: (number | null)[], s: number, from: number, to: number): number[] {
  const acc: number[][] = Array.from({ length: s }, () => []);
  for (let i = Math.max(0, from); i < Math.min(r.length, to); i++) if (r[i] !== null) acc[i % s].push(r[i]!);
  const raw = acc.map((x) => (x.length ? mean(x) : 1));
  const norm = mean(raw);
  return raw.map((v) => v / norm);
}

/** Seasonal pattern averaged over the whole history (kept for tests and comparison). */
export function seasonalFactors(y: number[], s: number): number[] | null {
  if (s <= 1 || y.length < s * 3) return null;
  const f = factorsIn(seasonalRatios(y, s), s, 0, y.length);
  // only keep seasonality if it moves things by more than ~2%
  return Math.max(...f) - Math.min(...f) > 0.04 ? f : null;
}

/**
 * Seasonal pattern that is allowed to drift over time (seasons change: winter
 * tourism grew, heating use shifted...). Each period is deseasonalised with the
 * pattern of the surrounding `years` years; the future uses the pattern of the
 * most recent `years` years.
 */
export function seasonalPattern(y: number[], s: number, years = 4): { hist: number[]; future: number[] } | null {
  if (s <= 1 || y.length < s * 3) return null;
  const r = seasonalRatios(y, s);
  const w = years * s;
  const future = factorsIn(r, s, y.length - 2 * w, y.length);
  if (Math.max(...future) - Math.min(...future) <= 0.04) return null;
  const cache = new Map<number, number[]>();
  const hist = y.map((_, i) => {
    // window of ±years around i, shifted inward at the edges, cached per start
    const from = Math.max(0, Math.min(i - w, y.length - 2 * w));
    if (!cache.has(from)) cache.set(from, factorsIn(r, s, from, from + 2 * w));
    return cache.get(from)![i % s];
  });
  return { hist, future };
}

type Holt = { level: number; trend: number; phi: number; alpha: number; beta: number; resid: number[]; sse: number };

/** Damped-trend Holt on (log) data; parameters by coarse grid search on SSE. */
export function fitHolt(y: number[], perYear = 4): Holt {
  // damping grid defined per quarter, converted to the series' own period length
  const phis = [0.85, 0.92, 0.96, 0.99].map((q) => Math.pow(q, 4 / perYear));
  let best: Holt | null = null;
  for (const alpha of [0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 0.95])
    for (const beta of [0.01, 0.05, 0.1, 0.2, 0.35])
      for (const phi of phis) {
        let level = y[0], trend = y.length > 1 ? y[1] - y[0] : 0, sse = 0;
        const resid: number[] = [];
        for (let i = 1; i < y.length; i++) {
          const f = level + phi * trend;
          const e = y[i] - f;
          resid.push(e);
          sse += e * e;
          const newLevel = f + alpha * e;
          trend = beta * (newLevel - level) + (1 - beta) * phi * trend;
          level = newLevel;
        }
        if (!best || sse < best.sse) best = { level, trend, phi, alpha, beta, resid, sse };
      }
  return best!;
}

function holtPath(m: Holt, h: number) {
  const out: number[] = [];
  let damp = 0;
  for (let k = 1; k <= h; k++) {
    damp += Math.pow(m.phi, k);
    out.push(m.level + damp * m.trend);
  }
  return out;
}

function driftPath(y: number[], h: number, s: number) {
  const n = Math.min(y.length - 1, Math.max(8, 3 * s)); // drift over the last ~3 years
  const d = (y[y.length - 1] - y[y.length - 1 - n]) / n;
  return Array.from({ length: h }, (_, k) => y[y.length - 1] + d * 0.8 * (k + 1)); // shrunk drift
}

type Core = { median: number[]; paths: number[][] };

/** Core forecast on an already-transformed (log, deseasonalised) array. */
function core(y: number[], h: number, sims: number, seed: number, scale = 1, s = 4): Core {
  const m = fitHolt(y, s);
  const hp = holtPath(m, h);
  const dp = driftPath(y, h, s);
  const median = hp.map((v, i) => (v + dp[i]) / 2);
  // bootstrap residuals through the damped-trend recursion
  // demeaned so the fan is centred on the ensemble median; scaled for calibration
  const raw = m.resid.slice(-Math.min(m.resid.length, 60));
  const mu = mean(raw);
  const r = raw.map((e) => (e - mu) * scale);
  const rand = rng(seed);
  const paths: number[][] = [];
  for (let s = 0; s < sims; s++) {
    let level = m.level, trend = m.trend;
    const path: number[] = [];
    for (let k = 0; k < h; k++) {
      const e = r[Math.floor(rand() * r.length)];
      const f = level + m.phi * trend;
      const yk = f + e;
      const newLevel = f + m.alpha * e;
      trend = m.beta * (newLevel - level) + (1 - m.beta) * m.phi * trend;
      level = newLevel;
      // re-centre simulated path on the ensemble median
      path.push(yk - hp[k] + median[k]);
    }
    paths.push(path);
  }
  return { median, paths };
}

export function forecast(
  obs: Obs[],
  freq: Freq,
  opts: { horizonYears?: number; sims?: number; seed?: number; backtest?: boolean; scale?: number; keepPaths?: boolean; tilt?: Tilt } = {},
): Forecast {
  // Calibrate band width: widen residuals until the historical 80% band actually
  // contained ~80% of outcomes in the backtest (one-step residuals understate
  // multi-step uncertainty).
  if (opts.backtest !== false && opts.scale === undefined) {
    let chosen: Forecast | null = null;
    for (const scale of [1, 1.25, 1.5, 1.8, 2.2, 2.7]) {
      const f = forecast(obs, freq, { ...opts, scale });
      chosen = f;
      if (!f.backtest || f.backtest.coverage80 >= 0.75) break;
    }
    return chosen!;
  }
  const s = periodsPerYear(freq);
  const h = Math.max(1, Math.round((opts.horizonYears ?? 1) * s));
  const sims = opts.sims ?? 2000;
  const seed = opts.seed ?? 42;
  const values = obs.map((o) => o.value);
  const positive = values.every((v) => v > 0);
  const fwd = (v: number) => (positive ? Math.log(v) : v);
  const inv = (v: number) => (positive ? Math.exp(v) : v);

  const sf = positive ? seasonalPattern(values, s) : null;
  const startIdx = obs.length; // seasonal index of the first forecast step
  const des = values.map((v, i) => fwd(sf ? v / sf.hist[i] : v));
  const { paths } = core(des, h, sims, seed, opts.scale ?? 1, s);
  // other variables' correction, phased in evenly over the horizon
  const tilt = opts.tilt?.now ?? 0;
  if (tilt) for (const path of paths) for (let k = 0; k < h; k++) path[k] += (tilt * (k + 1)) / h;

  const reseason = (v: number, k: number) => {
    const x = inv(v);
    return sf ? x * sf.future[(startIdx + k) % s] : x;
  };

  let p = obs[obs.length - 1].period;
  const points: ForecastPoint[] = [];
  for (let k = 0; k < h; k++) {
    p = nextPeriod(p, freq);
    const col = paths.map((path) => reseason(path[k], k)).sort((a, b) => a - b);
    points.push({
      period: p,
      p10: quantile(col, 0.1),
      p25: quantile(col, 0.25),
      p50: quantile(col, 0.5),
      p75: quantile(col, 0.75),
      p90: quantile(col, 0.9),
    });
  }
  const last = values[values.length - 1];
  // Compare like with like: the value one year before the horizon end (same season).
  // For a 1-year horizon that is simply the latest observation.
  const refIdx = values.length - 1 + h - s;
  const ref = refIdx >= 0 && refIdx < values.length ? values[refIdx] : last;
  const endVals = paths.map((path) => reseason(path[h - 1], h - 1));
  const probUp = endVals.filter((v) => v > ref).length / endVals.length;
  const medianChangePct = ((points[h - 1].p50 - ref) / Math.abs(ref)) * 100;

  return {
    method: `ensemble(damped-Holt, drift)${positive ? " on log" : ""}${sf ? ", seasonally adjusted" : ""}, band scale ${opts.scale ?? 1}`,
    horizon: h,
    points,
    probUp,
    medianChangePct,
    backtest: opts.backtest === false ? null : backtest(obs, freq, h, opts.scale ?? 1, opts.tilt?.at),
    ...(opts.keepPaths ? { samples: paths.map((path) => path.map((v, k) => reseason(v, k))), scale: opts.scale ?? 1 } : {}),
  };
}

/** Shortest history a backtest may start from. */
export const minTrain = (freq: Freq) => Math.max(periodsPerYear(freq) * 4, 12);

/** Up to 12 past moments, half a year apart, as the number of observations known then. */
export function backtestOrigins(n: number, freq: Freq, h: number): number[] {
  const out: number[] = [];
  for (let end = n - h; end >= minTrain(freq) && out.length < 12; end -= Math.max(1, Math.floor(periodsPerYear(freq) / 2))) out.push(end);
  return out;
}

/** Trend model's central h-step forecast only, without simulation (log scale for positive series). */
export function trendEnd(values: number[], freq: Freq, h: number, log: boolean): number {
  const s = periodsPerYear(freq);
  const sf = values.every((v) => v > 0) ? seasonalPattern(values, s) : null;
  const y = values.map((v, i) => (log ? Math.log(sf ? v / sf.hist[i] : v) : v));
  const end = (holtPath(fitHolt(y, s), h)[h - 1] + driftPath(y, h, s)[h - 1]) / 2;
  return sf ? end + Math.log(sf.future[(values.length + h - 1) % s]) : end;
}

/** Rolling-origin backtest: how far off was the h-step-ahead median, historically? */
export function backtest(obs: Obs[], freq: Freq, h: number, scale = 1, tiltAt?: (end: number) => number) {
  const s = periodsPerYear(freq);
  const origins = backtestOrigins(obs.length, freq, h);
  if (origins.length < 3) return null;
  let ape = 0, ae = 0, inside = 0;
  for (const end of origins) {
    const f = forecast(obs.slice(0, end), freq, { sims: 400, backtest: false, horizonYears: h / s, scale, tilt: tiltAt ? { now: tiltAt(end), at: tiltAt } : undefined });
    const actual = obs[end + h - 1].value;
    const pt = f.points[h - 1];
    ape += Math.abs((pt.p50 - actual) / actual);
    ae += Math.abs(pt.p50 - actual);
    if (actual >= pt.p10 && actual <= pt.p90) inside++;
  }
  return { origins: origins.length, mape: (ape / origins.length) * 100, coverage80: inside / origins.length, mae: ae / origins.length };
}

/**
 * Make a series contiguous for modelling. A missing period is filled from the
 * same period a year earlier, scaled by the average year-on-year change of the
 * nearest observed periods on either side (keeps the seasonal shape). Where a
 * gap cannot be filled (e.g. a whole missing year), the series is cut and only
 * the stretch after the last such gap is returned. Never used for display.
 */
export function fillGaps(obs: Obs[], f: Freq, maxGap = 6): { obs: Obs[]; filled: number } {
  if (obs.length < 2 || f === "A") return { obs, filled: 0 };
  const per = periodsPerYear(f);
  const have = new Map(obs.map((o) => [o.period, o.value]));
  const periods: string[] = [];
  for (let p = obs[0].period; p <= obs.at(-1)!.period; p = nextPeriod(p, f)) periods.push(p);
  const yoy = (i: number) => {
    const a = have.get(periods[i]);
    const b = i >= per ? have.get(periods[i - per]) : undefined;
    return a && b && a > 0 && b > 0 ? Math.log(a / b) : null;
  };
  const vals: (number | null)[] = periods.map((p) => have.get(p) ?? null);
  let start = 0;
  let filled = 0;
  for (let i = 0; i < periods.length; i++) {
    if (vals[i] !== null) continue;
    let j = i;
    while (j < periods.length && vals[j] === null) j++;
    const len = j - i;
    let ok = len <= maxGap && i - per >= start;
    let before: number | null = null;
    let after: number | null = null;
    for (let k = i - 1; k >= start && before === null; k--) before = yoy(k);
    for (let k = j; k < periods.length && after === null; k++) after = yoy(k);
    if (before === null || after === null) ok = false;
    if (!ok) {
      start = j;
      i = j - 1;
      continue;
    }
    const r = Math.exp((before! + after!) / 2);
    for (let k = i; k < j; k++) {
      const prev = vals[k - per];
      if (prev === null) {
        ok = false;
        break;
      }
      vals[k] = prev * r;
      filled++;
    }
    if (!ok) {
      start = j;
      i = j - 1;
    }
  }
  return { obs: periods.slice(start).map((p, k) => ({ period: p, value: vals[start + k]! })), filled };
}

/**
 * Replace a one-off shock window with a counterfactual for modelling: each
 * period is the same period of the year before the shock, moved geometrically
 * towards the same period of the year after it. Keeps the seasonal shape and the
 * underlying growth, but stops a pandemic-sized collapse from being resampled as
 * an ordinary yearly risk. Never used for display.
 */
export function bridgeShock(obs: Obs[], f: Freq, from: string, to: string): { obs: Obs[]; bridged: number } {
  const per = periodsPerYear(f);
  const idx = new Map(obs.map((o, i) => [o.period, i]));
  const i0 = idx.get(from), i1 = idx.get(to);
  if (i0 === undefined || i1 === undefined) return { obs, bridged: 0 };
  const out = obs.map((o) => ({ ...o }));
  let bridged = 0;
  for (let i = i0; i <= i1; i++) {
    // same season before the shock and after it
    let a = i - per;
    while (a >= i0) a -= per;
    let b = i + per;
    while (b <= i1) b += per;
    if (a < 0 || b >= obs.length) return { obs, bridged: 0 };
    const va = obs[a].value, vb = obs[b].value;
    if (!(va > 0 && vb > 0)) return { obs, bridged: 0 };
    const t = (i - a) / (b - a);
    out[i].value = va * Math.pow(vb / va, t);
    bridged++;
  }
  return { obs: out, bridged };
}

/**
 * Find one-off spikes that look like source errors (e.g. a misplaced digit):
 * a value more than `factor` times off both the same period a year before and
 * a year after, while those two agree with each other. Returns the series
 * without them (to be gap-filled) and the periods dropped. Never used for display.
 */
export function dropSpikes(obs: Obs[], f: Freq, factor = 3, skip?: { from: string; to: string }): { obs: Obs[]; dropped: string[] } {
  if (f === "A") return { obs, dropped: [] };
  const per = periodsPerYear(f);
  const val = new Map(obs.map((o) => [o.period, o.value]));
  const lim = Math.log(factor);
  const dropped = obs
    .filter((o) => {
      if (skip && o.period >= skip.from && o.period <= skip.to) return false;
      const a = val.get(nextPeriod(o.period, f, -per));
      const b = val.get(nextPeriod(o.period, f, per));
      if (!(a && b && a > 0 && b > 0 && o.value > 0)) return false;
      const la = Math.log(o.value / a), lb = Math.log(o.value / b);
      return Math.sign(la) === Math.sign(lb) && Math.abs(la) > lim && Math.abs(lb) > lim && Math.abs(Math.log(a / b)) < lim / 2;
    })
    .map((o) => o.period);
  const drop = new Set(dropped);
  return { obs: obs.filter((o) => !drop.has(o.period)), dropped };
}
