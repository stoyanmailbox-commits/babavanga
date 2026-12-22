/** The dearest home a household can buy with a loan under the Bulgarian National Bank's limits. */
import { payment } from "./stats";

/** Loan at most `ltv` of the home's value; all loan payments at most `dsti` of monthly income. */
export const LIMITS = [
  { from: "2024-10", ltv: 0.85, dsti: 0.5 },
  { from: "2027-02", ltv: 0.8, dsti: 0.45 },
];
export type Limits = (typeof LIMITS)[number];
export const MAX_YEARS = 30;

/** The limits in force in a month (YYYY-MM), and the next ones if already decided. */
export function limitsIn(month: string): { now: Limits; next?: Limits } {
  const i = Math.max(0, LIMITS.findLastIndex((l) => l.from <= month));
  return { now: LIMITS[i], next: LIMITS[i + 1] };
}

export type Household = { income: number; debts: number; savings: number; rate: number; years: number };

export function maxHome({ income, debts, savings, rate, years }: Household, limits: Limits) {
  const room = Math.max(0, income * limits.dsti - debts);
  const byIncome = room / payment(1, rate, years);
  const bySavings = (savings * limits.ltv) / (1 - limits.ltv);
  const loan = Math.min(byIncome, bySavings);
  return { loan, home: loan + savings, payment: payment(loan, rate, years), /** what stops the loan from being larger */ stops: byIncome < bySavings ? ("income" as const) : ("savings" as const), /** savings with which income would become the limit */ fullSavings: (byIncome * (1 - limits.ltv)) / limits.ltv };
}
