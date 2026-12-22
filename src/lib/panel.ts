/**
 * Evidence from other countries.
 *
 * Bulgaria's own history is short: home sales are published from 2017, and there
 * has been one boom and bust. These two models learn from many markets at once:
 *
 *  - House prices: how prices moved in the year after a given pace of growth, in
 *    some twenty European markets. The central path comes from price growth alone;
 *    what home sales were doing decides which past surprises count most, so falling
 *    sales mainly widen the downside. That is where sales proved informative in
 *    out-of-sample tests; as a plain "fewer sales, lower prices" term they did not
 *    improve the forecast. The idea follows the IMF's "house prices at risk".
 *  - Mortgage rates: how much of the change in short-term rates that markets expect
 *    reaches new housing loans, and how fast an unusually narrow margin over Euribor
 *    is rebuilt, across the euro area.
 *
 * Every estimate uses only outcomes already known at the date it is made for.
 */
import { nextPeriod, type Obs } from "./forecast";
import { ridge } from "./drivers";

type ByPeriod = Record<string, number>;
export type HousingPanel = { fetchedAt: string; /** price index */ prices: Record<string, ByPeriod>; /** home sales, % on a year earlier */ sales: Record<string, ByPeriod> };
export type RatesPanel = {
  fetchedAt: string;
  /** rate on new housing loans, % */
  mortgage: Record<string, ByPeriod>;
  euribor: ByPeriod;
  /** change in the short-term rate over the next year implied by the euro-area yield curve, pp */
  expected: ByPeriod;
  /** ECB deposit facility rate: date it took effect and level */
  policy: { date: string; rate: number }[];
};

/** Simulated paths: one array of future values per simulation. */
export type Paths = number[][];

const SIMS = 2000;
const logPct = (a: number, b: number) => 100 * Math.log(a / b);
/** Halvings and doublings say "extreme"; beyond that the size carries no more information. */
const salesLog = (yoyPct: number) => Math.max(-60, Math.min(60, 100 * Math.log(Math.max(0.01, 1 + yoyPct / 100))));

type Row = { geo?: string; known: string; x: number[]; y: number; s?: number };

/** Least squares; the tiny ridge term only keeps the solver stable. */
const ols = (rows: Row[]) => ridge(rows.map((r) => [1, ...r.x]), rows.map((r) => r.y), 1e-6);
const apply = (beta: number[], x: number[]) => x.reduce((a, v, i) => a + v * beta[i + 1], beta[0]);

/** `n` evenly spaced quantiles of weighted values: a deterministic sample of that distribution. */
export function weightedSample(values: number[], weights: number[], n: number): number[] {
  const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b]);
  const total = weights.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let j = 0, cum = weights[order[0]];
  for (let k = 0; k < n; k++) {
    const u = ((k + 0.5) / n) * total;
    while (cum < u && j < order.length - 1) cum += weights[order[++j]];
    out.push(values[order[j]]);
  }
  return out;
}

const memo = new WeakMap<object, Row[]>();
function cached(key: object, make: () => Row[]) {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key)!;
}

const MIN_ROWS = 60;
/** Width of "similar sales" in log %, and the small say every other episode keeps. */
const SALES_WIDTH = 8, FLOOR = 0.02;

const housingRows = (p: HousingPanel) =>
  cached(p, () =>
    Object.entries(p.sales).flatMap(([geo, sales]) => {
      const h = p.prices[geo] ?? {};
      return Object.entries(sales).flatMap(([q, s]) => {
        const before = h[nextPeriod(q, "Q", -4)], now = h[q], known = nextPeriod(q, "Q", 4), after = h[known];
        return before && now && after ? [{ geo, known, x: [logPct(now, before)], y: logPct(after, now), s: salesLog(s) }] : [];
      });
    }),
  );

/** Four quarters of a price index, from what followed similar moments across Europe. */
export function housingPaths(panel: HousingPanel, price: Obs[], sales: Obs[]): Paths | null {
  const last = price.at(-1)!;
  const before = price.find((o) => o.period === nextPeriod(last.period, "Q", -4))?.value;
  const rows = housingRows(panel).filter((r) => r.known <= last.period);
  if (!before || rows.length < MIN_ROWS) return null;
  const beta = ols(rows);
  const mu = apply(beta, [logPct(last.value, before)]);
  const now = sales.find((o) => o.period === last.period)?.value;
  const w = rows.map((r) => (now === undefined ? 1 : Math.exp(-(((r.s! - salesLog(now)) / SALES_WIDTH) ** 2) / 2) + FLOOR));
  const miss = weightedSample(rows.map((r) => r.y - apply(beta, r.x)), w, SIMS);
  return miss.map((e) => [1, 2, 3, 4].map((k) => last.value * Math.exp((mu * (k / 4) + e * Math.sqrt(k / 4)) / 100)));
}

export type Episodes = { n: number; countries: number; /** median price change over the next year, % */ median: number; /** share where growth slowed, and where prices fell */ slowed: number; fell: number };

/** What followed when prices were rising at least `minGrowth` % a year while sales fell by `minDrop` % or more. For display. */
export function housingEpisodes(panel: HousingPanel, minGrowth: number, minDrop: number): Episodes {
  const pct = (log: number) => (Math.exp(log / 100) - 1) * 100;
  const hit = housingRows(panel).filter((r) => pct(r.x[0]) >= minGrowth && pct(r.s!) <= -minDrop);
  const next = hit.map((r) => r.y).sort((a, b) => a - b);
  const share = (f: (r: Row) => boolean) => hit.filter(f).length / Math.max(1, hit.length);
  return { n: hit.length, countries: new Set(hit.map((r) => r.geo)).size, median: pct(next[Math.floor(next.length / 2)] ?? 0), slowed: share((r) => r.y < r.x[0]), fell: share((r) => r.y < 0) };
}

/** Margin over Euribor now, against its average over up to five years. */
function marginGap(rate: ByPeriod, euribor: ByPeriod, p: string) {
  const m: number[] = [];
  for (let k = 0; k < 60; k++) {
    const q = nextPeriod(p, "M", -k);
    if (rate[q] !== undefined && euribor[q] !== undefined) m.push(rate[q] - euribor[q]);
  }
  return m[0] - m.reduce((a, b) => a + b, 0) / m.length;
}

const rateRows = (p: RatesPanel) =>
  cached(p, () =>
    Object.values(p.mortgage).flatMap((rate) =>
      Object.keys(rate).flatMap((m) => {
        const known = nextPeriod(m, "M", 12);
        if (rate[known] === undefined || rate[nextPeriod(m, "M", -12)] === undefined || p.euribor[m] === undefined || p.expected[m] === undefined) return [];
        return [{ known, x: [marginGap(rate, p.euribor, m), p.expected[m]], y: rate[known] - rate[m] }];
      }),
    ),
  );

/** Twelve months of a mortgage rate, if it responds to the ECB as rates in the euro area do. */
export function ratePaths(panel: RatesPanel, rate: Obs[]): Paths | null {
  const last = rate.at(-1)!;
  const rows = rateRows(panel).filter((r) => r.known <= last.period);
  if (rows.length < MIN_ROWS || panel.expected[last.period] === undefined || panel.euribor[last.period] === undefined) return null;
  const beta = ols(rows);
  const own = Object.fromEntries(rate.map((o) => [o.period, o.value]));
  const mu = apply(beta, [marginGap(own, panel.euribor, last.period), panel.expected[last.period]]);
  const miss = weightedSample(rows.map((r) => r.y - apply(beta, r.x)), rows.map(() => 1), SIMS);
  return miss.map((e) => Array.from({ length: 12 }, (_, i) => Math.max(0, last.value + mu * ((i + 1) / 12) + e * Math.sqrt((i + 1) / 12))));
}
