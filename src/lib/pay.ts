/**
 * Where a salary sits among employees in Bulgaria.
 *
 * NSI/Eurostat publish four points of the pay distribution every four years: the
 * 10th percentile, the low-pay line (two thirds of the median) with the share below
 * it, the median and the 90th percentile. Between them we interpolate the way pay is
 * usually spread (log-normally), and move the points to today with the growth of the
 * average wage. So a percentile here is an estimate, not a count.
 */

/**
 * Payroll rules for an employee in the third work category born after 1959. Shares of gross pay:
 * `employee` and `employer` contributions up to the monthly `cap`, then income `tax` on the rest.
 * `employer` includes the lowest accident rate (0.4%; risky work pays up to 1.1%). `pension` is the part
 * of both that goes to the worker's own account in a universal pension fund.
 */
const RATES = { employee: 0.1378, employer: 0.1892, pension: 0.05, tax: 0.1 };
const RULES = [
  { from: "2026-08", cap: 2300, ...RATES },
  { from: "2027-01", cap: 2400, ...RATES },
];
export type Payroll = (typeof RULES)[number];
/** The rules in force in a month (YYYY-MM). */
export const payrollIn = (month: string): Payroll => RULES.findLast((r) => r.from <= month) ?? RULES[0];
/** lev for €1, fixed by law */
export const LEV = 1.95583;
/** Month the site was built (YYYY-MM): "today" for every rule that depends on the date. */
export const BUILD_MONTH = process.env.NEXT_PUBLIC_BUILD_MONTH ?? new Date().toISOString().slice(0, 7);
export const PAYROLL = payrollIn(BUILD_MONTH);
/** Today's rules, then the ones already passed for later. */
export const COMING_RULES: Payroll[] = [PAYROLL, ...RULES.filter((r) => r.from > BUILD_MONTH)];

/** Gross monthly pay → take-home, for a standard labour contract without tax reliefs. */
export function net(gross: number, r: Payroll = PAYROLL): number {
  return (gross - r.employee * Math.min(gross, r.cap)) * (1 - r.tax);
}
/** Take-home → gross. */
export function gross(netPay: number, r: Payroll = PAYROLL): number {
  const atCap = net(r.cap, r);
  return netPay <= atCap ? netPay / (1 - r.employee) / (1 - r.tax) : netPay / (1 - r.tax) + r.employee * r.cap;
}

/** Inverse of the normal distribution function (Acklam's approximation, error under 1e-8). */
export function probit(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p > 0.5) return -probit(1 - p);
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
/** Normal distribution function: the inverse of `probit`, by bisection, so the two always agree. */
function phi(z: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (probit(m) < z) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** Known points: share of people (0–1) at or below an amount. Sorted, at least two. */
export type Points = { share: number; value: number }[];

/** Straight lines through the points on log-normal paper; the end segments carry on outwards. */
function line(points: Points, find: (k: { z: number; x: number }) => number, at: number) {
  const k = points.map((p) => ({ z: probit(p.share), x: Math.log(p.value) }));
  let i = 0;
  while (i < k.length - 2 && at > find(k[i + 1])) i++;
  const a = k[i], b = k[i + 1];
  return { a, b };
}
/** Share of people (0–1) earning less than `value`. */
export function shareBelow(points: Points, value: number): number {
  if (value <= 0) return 0;
  const x = Math.log(value);
  const { a, b } = line(points, (k) => k.x, x);
  return phi(a.z + ((x - a.x) / (b.x - a.x)) * (b.z - a.z));
}
/** Amount that `share` (0–1) of people earn less than. */
export function valueAt(points: Points, share: number): number {
  const z = probit(share);
  const { a, b } = line(points, (k) => k.z, z);
  return Math.exp(a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x));
}

export type PaySurvey = { p10: number; median: number; p90: number; /** % below two thirds of the median */ lowShare: number };

/**
 * Survey points moved to today: every point grows with the average wage, but the
 * 10th percentile stays at least as far above the minimum wage as it was in the survey.
 */
export function payPoints(s: PaySurvey, growth: number, minWage?: { then: number; now: number }): Points {
  const low = (s.median * 2) / 3;
  const floor = minWage ? (s.p10 / minWage.then) * minWage.now : 0;
  const p10 = Math.min(Math.max(s.p10 * growth, floor), low * growth * 0.98);
  return [
    { share: 0.1, value: p10 },
    { share: s.lowShare / 100, value: low * growth },
    { share: 0.5, value: s.median * growth },
    { share: 0.9, value: s.p90 * growth },
  ];
}
