/**
 * Driver model ("Vanga v2") for quarterly price series.
 *
 * Instead of only extending the trend, it explains the quarterly change in REAL
 * (inflation-adjusted) prices with:
 *   - momentum: last quarter's real change
 *   - credit: year-on-year change in real new mortgage lending (more/less buying)
 *   - rates: year-on-year change in the mortgage interest rate
 *   - supply pipeline: year-on-year change in building permits
 *   - incomes: year-on-year change in real labour costs (wages)
 *   - affordability gap: how far prices have run ahead of wages vs. their
 *     long-run relation; a big gap pulls growth down → stagnation
 * Coefficients come from ridge regression on standardised drivers (small
 * samples, correlated drivers). Each driver's own future comes from the
 * univariate engine; the simulation draws driver paths, the model's residuals
 * and inflation together, then converts back to nominal prices.
 */
import { forecast, mean, nextPeriod, quantile, rng, type Forecast, type ForecastPoint, type Obs } from "./forecast";

export type DriverId = "momentum" | "credit" | "rates" | "permits" | "wages" | "gap";

export type DriverInputs = {
  /** target nominal price series, quarterly */
  price: Obs[];
  /** consumer price index, monthly */
  cpi: Obs[];
  /** new mortgage lending volume, monthly (nominal) */
  credit: Obs[];
  /** mortgage interest rate, monthly, % */
  rate: Obs[];
  /** building permits index, quarterly */
  permits: Obs[];
  /** labour cost index, quarterly (wage proxy) */
  wages: Obs[];
};

export type DriverForecast = {
  method: string;
  points: ForecastPoint[];
  /** same, in today's money (deflated by the CPI forecast) */
  realChangePct: { p10: number; p50: number; p90: number };
  /** probabilities for the year-ahead nominal change */
  probs: { fall: number; stagnate: number; rise: number; beatsInflation: number };
  /** contribution of each driver to the coming year's real change, in % points */
  contributions: Record<DriverId, number>;
  coefficients: Record<DriverId, number>;
  /** expected inflation over the year (median), % */
  inflationPct: number;
  fitR2: number;
  sample: { from: string; to: string; n: number };
  backtest: { origins: number; mape: number; coverage80: number } | null;
  samples?: number[][];
};

export const STAGNATION_BAND = 2; // ±2% nominal over a year counts as "stagnation"

/* ---------- small helpers ---------- */

const toQuarter = (p: string) => {
  const m = p.match(/^(\d{4})-(\d{2})$/);
  return m ? `${m[1]}-Q${Math.floor((Number(m[2]) - 1) / 3) + 1}` : p;
};

/** Monthly → quarterly (mean or sum), only complete quarters. */
export function quarterly(obs: Obs[], how: "mean" | "sum" = "mean"): Obs[] {
  const by = new Map<string, number[]>();
  for (const o of obs) {
    const q = toQuarter(o.period);
    if (!by.has(q)) by.set(q, []);
    by.get(q)!.push(o.value);
  }
  return [...by.entries()]
    .filter(([, v]) => v.length === 3)
    .map(([period, v]) => ({ period, value: how === "sum" ? v.reduce((a, b) => a + b, 0) : mean(v) }))
    .sort((a, b) => a.period.localeCompare(b.period));
}

const asMap = (o: Obs[]) => new Map(o.map((x) => [x.period, x.value]));
const prevQ = (p: string, k = 1) => nextPeriod(p, "Q", -k);

/** Solve (XᵀX + λI)β = Xᵀy by Gaussian elimination (intercept not penalised). */
export function ridge(X: number[][], y: number[], lambda: number): number[] {
  const k = X[0].length;
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lambda : 0)));
  const b = Array.from({ length: k }, (_, i) => X.reduce((s, r, n) => s + r[i] * y[n], 0));
  for (let c = 0; c < k; c++) {
    let piv = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    [b[c], b[piv]] = [b[piv], b[c]];
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let j = c; j < k; j++) A[r][j] -= f * A[c][j];
      b[r] -= f * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]);
}

/* ---------- feature construction ---------- */

const DRIVERS: DriverId[] = ["momentum", "credit", "rates", "permits", "wages", "gap"];

type Panel = {
  periods: string[];
  realPrice: Map<string, number>; // log real price
  feats: Map<string, Record<DriverId, number>>; // features dated t (used to predict t+1)
};

/** Builds log-real series and driver features on the common quarterly calendar. */
function panel(inp: DriverInputs, cpiQ: Map<string, number>, creditQ: Map<string, number>, rateQ: Map<string, number>, permits: Map<string, number>, wages: Map<string, number>, price: Map<string, number>): Panel {
  const periods = [...price.keys()].filter((p) => cpiQ.has(p)).sort();
  const realPrice = new Map(periods.map((p) => [p, Math.log(price.get(p)! / cpiQ.get(p)!)]));
  // affordability: log(real price / real wages); gap = deviation from its expanding mean
  const aff = new Map<string, number>();
  for (const p of periods) if (wages.has(p)) aff.set(p, Math.log(price.get(p)! / wages.get(p)!));
  const feats = new Map<string, Record<DriverId, number>>();
  let affSum = 0, affN = 0;
  for (const p of periods) {
    const a = aff.get(p);
    if (a !== undefined) { affSum += a; affN++; }
    const p1 = prevQ(p), p4 = prevQ(p, 4);
    const need = [realPrice.get(p1), creditQ.get(p), creditQ.get(p4), cpiQ.get(p4), rateQ.get(p), rateQ.get(p4), permits.get(p), permits.get(p4), wages.get(p), wages.get(p4), a];
    if (need.some((v) => v === undefined) || affN < 8) continue;
    const infl4 = Math.log(cpiQ.get(p)! / cpiQ.get(p4)!);
    feats.set(p, {
      momentum: realPrice.get(p)! - realPrice.get(p1)!,
      credit: Math.log(creditQ.get(p)! / creditQ.get(p4)!) - infl4,
      rates: rateQ.get(p)! - rateQ.get(p4)!,
      permits: Math.log(permits.get(p)! / permits.get(p4)!),
      wages: Math.log(wages.get(p)! / wages.get(p4)!) - infl4,
      gap: a! - affSum / affN,
    });
  }
  void inp;
  return { periods, realPrice, feats };
}

/* ---------- the model ---------- */

type Fitted = { beta: number[]; mu: number[]; sd: number[]; resid: number[]; r2: number; from: string; to: string; n: number };

function fit(pn: Panel, lambda: number): Fitted {
  const rows: number[][] = [], y: number[] = [], used: string[] = [];
  for (const [p, f] of pn.feats) {
    const nx = nextPeriod(p, "Q");
    if (!pn.realPrice.has(nx)) continue;
    rows.push(DRIVERS.map((d) => f[d]));
    y.push(pn.realPrice.get(nx)! - pn.realPrice.get(p)!);
    used.push(nx);
  }
  const mu = DRIVERS.map((_, j) => mean(rows.map((r) => r[j])));
  // a constant driver carries no information: give it unit scale so it stays inert
  const sd = DRIVERS.map((_, j) => {
    const v = Math.sqrt(mean(rows.map((r) => (r[j] - mu[j]) ** 2)));
    return v > 1e-8 ? v : 1;
  });
  const X = rows.map((r) => [1, ...r.map((v, j) => (v - mu[j]) / sd[j])]);
  const beta = ridge(X, y, lambda);
  const pred = X.map((r) => r.reduce((s, v, j) => s + v * beta[j], 0));
  const resid = y.map((v, i) => v - pred[i]);
  const ym = mean(y);
  const r2 = 1 - resid.reduce((s, e) => s + e * e, 0) / y.reduce((s, v) => s + (v - ym) ** 2, 0);
  return { beta, mu, sd, resid, r2, from: used[0], to: used.at(-1)!, n: y.length };
}

/** Pick a value from a forecast's quantile band by a uniform draw (comonotone path). */
function draw(points: ForecastPoint[], k: number, u: number) {
  const p = points[Math.min(k, points.length - 1)];
  const qs: [number, number][] = [[0, p.p10 - (p.p25 - p.p10)], [0.1, p.p10], [0.25, p.p25], [0.5, p.p50], [0.75, p.p75], [0.9, p.p90], [1, p.p90 + (p.p90 - p.p75)]];
  for (let i = 1; i < qs.length; i++)
    if (u <= qs[i][0]) {
      const [a, va] = qs[i - 1], [b, vb] = qs[i];
      return va + ((u - a) / (b - a)) * (vb - va);
    }
  return qs.at(-1)![1];
}

export function driverForecast(
  inp: DriverInputs,
  opts: { sims?: number; seed?: number; backtest?: boolean; lambda?: number; scale?: number; keepPaths?: boolean } = {},
): DriverForecast | null {
  // Tune: ridge strength by backtest error, then widen residuals until the
  // historical 80% band held ~80% of outcomes.
  if (opts.backtest !== false && (opts.lambda === undefined || opts.scale === undefined)) {
    let bestL = 8, bestM = Infinity;
    for (const l of [2, 8, 25, 80]) {
      const bt = driverBacktest(inp, l, 1);
      if (bt && bt.mape < bestM) { bestM = bt.mape; bestL = l; }
    }
    let out: DriverForecast | null = null;
    for (const sc of [1, 1.5, 2, 2.6, 3.3, 4.2]) {
      out = driverForecast(inp, { ...opts, lambda: bestL, scale: sc });
      if (!out?.backtest || out.backtest.coverage80 >= 0.75) break;
    }
    return out;
  }
  const sims = opts.sims ?? 2000, lambda = opts.lambda ?? 8, scale = opts.scale ?? 1;
  const cpiQo = quarterly(inp.cpi), creditQo = quarterly(inp.credit, "sum"), rateQo = quarterly(inp.rate);
  const pn = panel(inp, asMap(cpiQo), asMap(creditQo), asMap(rateQo), asMap(inp.permits), asMap(inp.wages), asMap(inp.price));
  if (pn.feats.size < 24) return null;
  const m = fit(pn, lambda);
  const last = inp.price.at(-1)!.period;
  if (!pn.feats.has(last)) return null; // drivers lag the price → can't start from here

  // univariate forecasts of each driver's underlying series, 1 year ahead (+1 quarter slack)
  const uni = (o: Obs[], f: "M" | "Q") => forecast(o, f, { backtest: false, sims: 600, horizonYears: 1.25 });
  const fCpi = uni(cpiQo, "Q"), fCredit = uni(creditQo, "Q"), fRate = uni(rateQo, "Q"), fPermits = uni(inp.permits, "Q"), fWages = uni(inp.wages, "Q");
  const lastIdx = (o: Obs[]) => o.findIndex((x) => x.period === last);

  const rand = rng(opts.seed ?? 7);
  const H = 4;
  const ends: number[] = [], realEnds: number[] = [], inflEnds: number[] = [], paths: number[][] = [];
  const contrib = Object.fromEntries(DRIVERS.map((d) => [d, 0])) as Record<DriverId, number>;
  const basePrice = inp.price.at(-1)!.value;

  for (let s = 0; s < sims; s++) {
    const u = { cpi: rand(), credit: rand(), rate: rand(), permits: rand(), wages: rand() };
    // series value at quarter offset k (0 = last observed quarter) — history or simulated future
    const at = (hist: Obs[], f: Forecast, uu: number, k: number) => {
      const i = lastIdx(hist);
      if (i >= 0 && i + k < hist.length) return hist[i + k].value;
      const lastHist = hist.length - 1 - i; // how many quarters of history exist beyond `last`
      return draw(f.points, k - lastHist - 1, uu);
    };
    const cpiAt = (k: number) => at(cpiQo, fCpi, u.cpi, k), credAt = (k: number) => at(creditQo, fCredit, u.credit, k);
    const rateAt = (k: number) => at(rateQo, fRate, u.rate, k), permAt = (k: number) => at(inp.permits, fPermits, u.permits, k), wageAt = (k: number) => at(inp.wages, fWages, u.wages, k);
    const hist4 = (o: Obs[], k: number) => o[lastIdx(o) + k - 4]?.value; // value 4 quarters before offset k (k ≤ 3 → history)

    let realLog = pn.realPrice.get(last)!;
    let prevReal = pn.realPrice.get(prevQ(last))!;
    // running affordability statistics for the gap term
    const lastFeat = pn.feats.get(last)!;
    let gap = lastFeat.gap;
    const path: number[] = [];
    for (let k = 0; k < H; k++) {
      const infl4 = Math.log(cpiAt(k) / (k < 4 ? hist4(cpiQo, k) ?? cpiAt(k) : cpiAt(k - 4)));
      const f: Record<DriverId, number> =
        k === 0
          ? lastFeat
          : {
              momentum: realLog - prevReal,
              credit: Math.log(credAt(k) / (hist4(creditQo, k) ?? credAt(k))) - infl4,
              rates: rateAt(k) - (hist4(rateQo, k) ?? rateAt(k)),
              permits: Math.log(permAt(k) / (hist4(inp.permits, k) ?? permAt(k))),
              wages: Math.log(wageAt(k) / (hist4(inp.wages, k) ?? wageAt(k))) - infl4,
              gap,
            };
      const z = DRIVERS.map((d, j) => (f[d] - m.mu[j]) / m.sd[j]);
      const e = m.resid[Math.floor(rand() * m.resid.length)] * scale;
      const dy = m.beta[0] + z.reduce((acc, v, j) => acc + v * m.beta[j + 1], 0) + e;
      if (s < 400) DRIVERS.forEach((d, j) => (contrib[d] += (z[j] * m.beta[j + 1]) / 400));
      prevReal = realLog;
      realLog += dy;
      // gap moves with real prices relative to real wages
      gap += dy - (Math.log(wageAt(k + 1) / wageAt(k)) - Math.log(cpiAt(k + 1) / cpiAt(k)));
      path.push(Math.exp(realLog) * cpiAt(k + 1));
    }
    paths.push(path);
    ends.push(path[H - 1]);
    realEnds.push(Math.exp(realLog - pn.realPrice.get(last)!) - 1);
    inflEnds.push(cpiAt(H) / cpiAt(0) - 1);
  }

  const points: ForecastPoint[] = [];
  let p = last;
  for (let k = 0; k < H; k++) {
    p = nextPeriod(p, "Q");
    const col = paths.map((x) => x[k]).sort((a, b) => a - b);
    points.push({ period: p, p10: quantile(col, 0.1), p25: quantile(col, 0.25), p50: quantile(col, 0.5), p75: quantile(col, 0.75), p90: quantile(col, 0.9) });
  }
  const chg = ends.map((v) => (v / basePrice - 1) * 100);
  const realS = [...realEnds].sort((a, b) => a - b).map((v) => v * 100);
  const infl = [...inflEnds].sort((a, b) => a - b);
  const share = (f: (i: number) => boolean) => chg.filter((_, i) => f(i)).length / chg.length;

  return {
    method: `ridge driver model on real prices (λ=${lambda}, band scale ${scale}) + CPI forecast`,
    points,
    realChangePct: { p10: quantile(realS, 0.1), p50: quantile(realS, 0.5), p90: quantile(realS, 0.9) },
    probs: {
      fall: share((i) => chg[i] < -STAGNATION_BAND),
      stagnate: share((i) => Math.abs(chg[i]) <= STAGNATION_BAND),
      rise: share((i) => chg[i] > STAGNATION_BAND),
      beatsInflation: share((i) => realEnds[i] > 0),
    },
    contributions: Object.fromEntries(DRIVERS.map((d) => [d, contrib[d] * 100])) as Record<DriverId, number>,
    coefficients: Object.fromEntries(DRIVERS.map((d, j) => [d, m.beta[j + 1]])) as Record<DriverId, number>,
    inflationPct: quantile(infl, 0.5) * 100,
    fitR2: m.r2,
    sample: { from: m.from, to: m.to, n: m.n },
    backtest: opts.backtest === false ? null : driverBacktest(inp, lambda, scale),
    ...(opts.keepPaths ? { samples: paths } : {}),
  };
}

/** Rolling-origin backtest using only data available at each origin. */
function driverBacktest(inp: DriverInputs, lambda: number, scale: number) {
  const origins: string[] = [];
  const pr = inp.price;
  for (let i = pr.length - 5; i > pr.length - 5 - 24 && origins.length < 12; i -= 2) origins.push(pr[i].period);
  let ape = 0, inside = 0, n = 0;
  for (const o of origins) {
    const cut = (x: Obs[]) => x.filter((v) => toQuarter(v.period) <= o);
    const f = driverForecast({ price: cut(inp.price), cpi: cut(inp.cpi), credit: cut(inp.credit), rate: cut(inp.rate), permits: cut(inp.permits), wages: cut(inp.wages) }, { sims: 300, backtest: false, lambda, scale });
    const actual = pr.find((v) => v.period === nextPeriod(o, "Q", 4))?.value;
    if (!f || actual === undefined) continue;
    const pt = f.points[3];
    ape += Math.abs(pt.p50 / actual - 1);
    if (actual >= pt.p10 && actual <= pt.p90) inside++;
    n++;
  }
  return n >= 3 ? { origins: n, mape: (ape / n) * 100, coverage80: inside / n } : null;
}

/**
 * Blend the trend model and the driver model by simulated paths, weighting each
 * by inverse backtest error (the model that has been less wrong gets more say).
 */
export function blend(trend: Forecast, drv: DriverForecast, base: number, seed = 11): { points: ForecastPoint[]; weightDriver: number; probUp: number; probs: DriverForecast["probs"] } {
  const a = trend.backtest?.mape ?? 10, b = drv.backtest?.mape ?? 10;
  const w = 1 / b / (1 / a + 1 / b);
  const r = rng(seed);
  const T = trend.samples!, D = drv.samples!;
  const n = Math.min(T.length, D.length);
  const mix = Array.from({ length: n }, () => (r() < w ? D[Math.floor(r() * D.length)] : T[Math.floor(r() * T.length)]));
  const points = drv.points.map((pt, k) => {
    const col = mix.map((x) => x[k]).sort((x, y) => x - y);
    return { period: pt.period, p10: quantile(col, 0.1), p25: quantile(col, 0.25), p50: quantile(col, 0.5), p75: quantile(col, 0.75), p90: quantile(col, 0.9) };
  });
  const chg = mix.map((x) => (x[x.length - 1] / base - 1) * 100);
  const share = (f: (v: number) => boolean) => chg.filter(f).length / chg.length;
  return {
    points,
    weightDriver: w,
    probUp: share((v) => v > 0),
    probs: {
      fall: share((v) => v < -STAGNATION_BAND),
      stagnate: share((v) => Math.abs(v) <= STAGNATION_BAND),
      rise: share((v) => v > STAGNATION_BAND),
      beatsInflation: share((v) => v > drv.inflationPct),
    },
  };
}
