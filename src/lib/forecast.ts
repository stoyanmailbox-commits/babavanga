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

export type Forecast = {
  method: string;
  horizon: number;
  points: ForecastPoint[];
  /** P(value at end of horizon > latest observation) */
  probUp: number;
  /** median % change from latest observation to end of horizon */
  medianChangePct: number;
  backtest: { origins: number; mape: number; coverage80: number; mae?: number } | null;
  /** simulated value paths (only with keepPaths; never written to disk) */
  samples?: number[][];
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
export function seasonalFactors(y: number[], s: number): number[] | null {
  if (s <= 1 || y.length < s * 3) return null;
  const ratios: number[][] = Array.from({ length: s }, () => []);
  for (let i = Math.ceil(s / 2); i < y.length - Math.ceil(s / 2); i++) {
    let ma: number;
    if (s % 2 === 0) {
      let sum = 0.5 * y[i - s / 2] + 0.5 * y[i + s / 2];
      for (let j = i - s / 2 + 1; j < i + s / 2; j++) sum += y[j];
      ma = sum / s;
    } else {
      let sum = 0;
      for (let j = i - (s - 1) / 2; j <= i + (s - 1) / 2; j++) sum += y[j];
      ma = sum / s;
    }
    ratios[i % s].push(y[i] / ma);
  }
  const raw = ratios.map((r) => (r.length ? mean(r) : 1));
  const norm = mean(raw);
  const f = raw.map((v) => v / norm);
  // only keep seasonality if it moves things by more than ~2%
  const amp = Math.max(...f) - Math.min(...f);
  return amp > 0.04 ? f : null;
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
  opts: { horizonYears?: number; sims?: number; seed?: number; backtest?: boolean; scale?: number; keepPaths?: boolean } = {},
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

  const sf = positive ? seasonalFactors(values, s) : null;
  const startIdx = obs.length; // seasonal index of the first forecast step
  const des = values.map((v, i) => fwd(sf ? v / sf[i % s] : v));
  const { paths } = core(des, h, sims, seed, opts.scale ?? 1, s);

  const reseason = (v: number, k: number) => {
    const x = inv(v);
    return sf ? x * sf[(startIdx + k) % s] : x;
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
    backtest: opts.backtest === false ? null : backtest(obs, freq, h, opts.scale ?? 1),
    ...(opts.keepPaths ? { samples: paths.map((path) => path.map((v, k) => reseason(v, k))) } : {}),
  };
}

/** Rolling-origin backtest: how far off was the h-step-ahead median, historically? */
export function backtest(obs: Obs[], freq: Freq, h: number, scale = 1) {
  const s = periodsPerYear(freq);
  const minTrain = Math.max(s * 4, 12);
  const origins: number[] = [];
  for (let end = obs.length - h; end >= minTrain && origins.length < 12; end -= Math.max(1, Math.floor(s / 2))) origins.push(end);
  if (origins.length < 3) return null;
  let ape = 0, ae = 0, inside = 0;
  for (const end of origins) {
    const f = forecast(obs.slice(0, end), freq, { sims: 400, backtest: false, horizonYears: h / s, scale });
    const actual = obs[end + h - 1].value;
    const pt = f.points[h - 1];
    ape += Math.abs((pt.p50 - actual) / actual);
    ae += Math.abs(pt.p50 - actual);
    if (actual >= pt.p10 && actual <= pt.p90) inside++;
  }
  return { origins: origins.length, mape: (ape / origins.length) * 100, coverage80: inside / origins.length, mae: ae / origins.length };
}
