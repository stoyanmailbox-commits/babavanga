/**
 * What the state takes out of one job: contributions and income tax on the pay,
 * then VAT and fuel excise when the take-home money is spent.
 */
import { PAYROLL, type Payroll } from "./pay";

export const VAT = 0.2;
/** € per litre, between petrol (0.363) and diesel (0.330) */
export const FUEL_EXCISE = 0.35;

export type Spending = {
  /** share (0–1) of take-home pay spent on things sold with 20% VAT */
  taxed: number;
  /** litres of fuel a month */
  fuel: number;
};

export function taxes(gross: number, spending: Spending, rules: Payroll = PAYROLL) {
  const base = Math.min(gross, rules.cap);
  const employer = base * rules.employer, employee = base * rules.employee;
  const income = (gross - employee) * rules.tax;
  const net = gross - employee - income;
  // the shelf price already includes the tax
  const vat = (net * spending.taxed * VAT) / (1 + VAT);
  const excise = spending.fuel * FUEL_EXCISE;
  const cost = gross + employer;
  const total = employer + employee + income + vat + excise;
  return { cost, employer, employee, income, net, vat, excise, total, /** of the contributions, money in the worker's own pension account */ pension: base * rules.pension, rate: total / cost };
}

/** Share of the whole labour cost taken before the pay arrives: contributions and income tax. */
export const payrollRate = (gross: number, rules: Payroll = PAYROLL) => taxes(gross, { taxed: 0, fuel: 0 }, rules).rate;
