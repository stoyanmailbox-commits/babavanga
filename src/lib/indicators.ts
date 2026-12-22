/**
 * Indicator model: lets every other variable speak in every forecast.
 *
 * The trend model knows only a series' own past. This one studies the trend
 * model's past MISSES: at each past date it notes how all other variables were
 * moving (year-on-year), and learns which movements came before the trend was too
 * low or too high. Today's movements then give a correction to today's trend.
 *
 * Guards against finding patterns in noise:
 *  - ridge regression with strong shrinkage, averaged over three strengths;
 *  - each past prediction uses only misses already known at that date;
 *  - the correction is scaled by a weight learned from earlier predictions, which
 *    goes to zero when the variables have not helped;
 *  - it is dropped altogether unless it lowered the past error;
 *  - a plain rival, "the trend usually runs too low/high by this much", uses no
 *    variables at all. The variables are only used where they beat it.
 */
import { backtest, backtestOrigins, forecast, minTrain, trendEnd, type Forecast, type Freq, type IndicatorSummary, type Obs, type Tilt } from "./forecast";
import { ridge } from "./drivers";

export type Indicator = { id: string; obs: Obs[]; freq: Freq; rate: boolean };

/** Month count at which a period ends: 2025-Q2 and 2025-06 end together. */
export function endMonth(p: string): number {
  const y = Number(p.slice(0, 4)) * 12;
  if (p.length === 4) return y + 12;
  return y + (p[5] === "Q" ? Number(p[6]) * 3 : Number(p.slice(5)));
}

type Growth = { end: number; g: number }[];

/** Year-on-year change (log, or difference for rates), dated by period end. */
function growth(obs: Obs[], log: boolean): Growth {
  const by = new Map(obs.map((o) => [endMonth(o.period), o.value]));
  const out: Growth = [];
  for (const [end, v] of by) {
    const b = by.get(end - 12);
    if (b !== undefined) out.push({ end, g: log ? Math.log(v / b) : v - b });
  }
  return out.sort((a, b) => a.end - b.end);
}

/** Latest value dated at or before `month`, unless it is over 9 months old. */
function asOf(g: Growth, month: number): number | undefined {
  let lo = 0, hi = g.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (g[mid].end <= month) lo = mid + 1;
    else hi = mid;
  }
  const x = g[lo - 1];
  return x && month - x.end <= 9 ? x.g : undefined;
}

const STRENGTHS = [1, 3, 10];
const MIN_ROWS = 16;
const MIN_COVER = 0.7;

export type Tilted = { tilt: Tilt; summary: IndicatorSummary };

/** Best correction for a series: the variables, the plain rival, or none. */
export function indicatorTilt(target: { id: string; obs: Obs[]; freq: Freq }, pool: Indicator[]): Tilted | null {
  const vars = correction(target, pool, "variables"), bias = correction(target, pool, "bias");
  if (!vars || !bias) return (vars ?? bias)?.tilted ?? null;
  return vars.error < bias.error ? vars.tilted : bias.tilted;
}

function correction(target: { id: string; obs: Obs[]; freq: Freq }, pool: Indicator[], kind: IndicatorSummary["kind"]): { tilted: Tilted; error: number } | null {
  const { obs, freq } = target;
  if (freq === "A") return null; // too few years to learn from
  const n = obs.length;
  const h = freq === "M" ? 12 : 4;
  const values = obs.map((o) => o.value);
  const log = values.every((v) => v > 0);
  const f = (v: number) => (log ? Math.log(v) : v);
  const ends = obs.map((o) => endMonth(o.period));

  // Data arrive with different delays. Each variable is used as fresh (or as late)
  // relative to the target as it is today, at every past date too.
  const vars = pool
    .filter((p) => p.id !== target.id && p.freq !== "A" && p.obs.length)
    .map((p) => {
      const lvl = !p.rate && p.obs.every((o) => o.value > 0);
      return { id: p.id, g: growth(p.obs, lvl), lead: Math.min(6, endMonth(p.obs.at(-1)!.period) - ends[n - 1]) };
    })
    .filter((v) => v.lead > -9);
  const own = growth(obs, log);

  /** features known when the target's last observation is number `end - 1` */
  const features = (end: number): (number | undefined)[] => {
    const m = ends[end - 1];
    const now = asOf(own, m), before = asOf(own, m - 6);
    return [now, now !== undefined && before !== undefined ? now - before : undefined, ...vars.map((v) => asOf(v.g, m + v.lead))];
  };
  const ids = ["self", "self", ...vars.map((v) => v.id)];

  // past misses of the trend model; dates counted back from the latest so they line up with the backtest
  const rows: { end: number; miss: number; x: (number | undefined)[] }[] = [];
  for (let end = n - h; end >= minTrain(freq); end -= freq === "M" ? 2 : 1)
    rows.unshift({ end, miss: f(values[end + h - 1]) - trendEnd(values.slice(0, end), freq, h, log), x: features(end) });

  /** correction predicted at `end`, with each variable's part, from misses known by then */
  const predict = (end: number) => {
    const train = rows.filter((r) => r.end + h <= end);
    if (train.length < MIN_ROWS) return null;
    const x = features(end);
    const use = kind === "bias" ? [] : ids.map((_, j) => j).filter((j) => x[j] !== undefined && train.filter((r) => r.x[j] !== undefined).length >= MIN_COVER * train.length);
    const stats = use.map((j) => {
      const v = train.flatMap((r) => (r.x[j] === undefined ? [] : [r.x[j]!]));
      const mu = v.reduce((a, b) => a + b, 0) / v.length;
      return { mu, sd: Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length) || 1 };
    });
    // unknown → average; extremes (COVID) capped at 2.5 standard deviations
    const z = (row: (number | undefined)[]) => use.map((j, i) => (row[j] === undefined ? 0 : Math.max(-2.5, Math.min(2.5, (row[j]! - stats[i].mu) / stats[i].sd))));
    const X = train.map((r) => [1, ...z(r.x)]);
    const y = train.map((r) => r.miss);
    const zn = z(x);
    const parts = new Map<string, number>();
    let total = 0;
    for (const s of STRENGTHS) {
      const beta = ridge(X, y, s * train.length);
      total += beta[0] / STRENGTHS.length;
      parts.set("bias", (parts.get("bias") ?? 0) + beta[0] / STRENGTHS.length);
      zn.forEach((v, i) => {
        const c = (v * beta[i + 1]) / STRENGTHS.length;
        total += c;
        parts.set(ids[use[i]], (parts.get(ids[use[i]]) ?? 0) + c);
      });
    }
    // never correct by more than the trend has typically missed
    const cap = 1.5 * (y.reduce((a, b) => a + Math.abs(b), 0) / y.length);
    return { total: Math.max(-cap, Math.min(cap, total)), parts, count: new Set(use.map((j) => ids[j]).filter((i) => i !== "self")).size };
  };

  const past = rows.map((r) => ({ end: r.end, miss: r.miss, pred: predict(r.end)?.total })).filter((r): r is { end: number; miss: number; pred: number } => r.pred !== undefined);
  /** share of the correction to apply at `end`: least-squares fit of misses on earlier predictions, pulled to zero */
  const weight = (end: number) => {
    const known = past.filter((r) => r.end + h <= end);
    if (known.length < 6) return 0;
    const mm = known.reduce((a, r) => a + r.miss * r.miss, 0) / known.length;
    const num = known.reduce((a, r) => a + r.miss * r.pred, 0);
    const den = known.reduce((a, r) => a + r.pred * r.pred, 0) + mm; // + mm = one imaginary miss the variables did not see coming
    return Math.max(0, Math.min(1, num / den));
  };
  const at = (end: number) => (predict(end)?.total ?? 0) * weight(end);

  const now = predict(n);
  const w = weight(n);
  if (!now || w < 0.05) return null;
  const origins = backtestOrigins(n, freq, h);
  const cache = new Map(origins.map((o) => [o, at(o)]));
  // the past test must include enough dates where the variables had a say
  if ([...cache.values()].filter((v) => v !== 0).length < 5) return null;
  const tilt: Tilt = { now: now.total * w, at: (e) => cache.get(e) ?? 0 };
  const plain = backtest(obs, freq, h), better = backtest(obs, freq, h, 1, tilt.at);
  if (!plain || !better) return null;
  const crosses = !log;
  if (crosses ? better.mae >= plain.mae * 0.98 : better.mape >= plain.mape * 0.98) return null;
  const pct = (v: number) => (log ? (Math.exp(v) - 1) * 100 : v);
  const summary: IndicatorSummary = {
    kind,
    count: kind === "bias" ? pool.length : now.count,
    weight: w,
    effect: pct(tilt.now),
    trendMape: plain.mape,
    trendMae: plain.mae,
    top: [...now.parts].map(([id, v]) => ({ id, effect: pct(v * w) })).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect)).slice(0, 6),
  };
  return { tilted: { tilt, summary }, error: crosses ? better.mae : better.mape };
}

/**
 * Forecast with the best correction, or the plain trend forecast. The decision is
 * made on the finished forecasts (after band calibration, which can move the
 * median), so a correction that does not improve what readers see is never used.
 */
export function forecastWithIndicators(target: { id: string; obs: Obs[]; freq: Freq }, pool: Indicator[], opts: { keepPaths?: boolean } = {}): Forecast {
  const plain = forecast(target.obs, target.freq, opts);
  const ind = indicatorTilt(target, pool);
  if (!ind || !plain.backtest) return plain;
  const better = forecast(target.obs, target.freq, { ...opts, tilt: ind.tilt });
  const positive = target.obs.every((o) => o.value > 0);
  const err = (f: Forecast) => (positive ? f.backtest!.mape : f.backtest!.mae!);
  if (err(better) >= err(plain) * 0.98) return plain;
  better.indicators = { ...ind.summary, trendMape: plain.backtest.mape, trendMae: plain.backtest.mae! };
  better.method +=
    ind.summary.kind === "variables"
      ? `; corrected by ${ind.summary.count} other variables (weight ${ind.summary.weight.toFixed(2)})`
      : `; corrected for the trend's usual miss (weight ${ind.summary.weight.toFixed(2)})`;
  return better;
}
