/** What an old sum of money is worth today, by where it was kept. */
export type Monthly = [period: string, value: number][];

/** Year-long deposits, renewed every 12 months at the rate for new deposits in that month. Growth factor for each month from `from`. */
export function depositPath(rates: Monthly, from: string, months: string[]): number[] {
  const at = new Map(rates);
  const start = months.indexOf(from);
  if (start < 0) throw new Error(`no month ${from}`);
  let sum = 1, rate = 0;
  return months.slice(start).map((_, i) => {
    const into = i % 12;
    if (into === 0) {
      if (i) sum *= 1 + rate / 100;
      // the newest month may not have a rate yet: keep the last one
      rate = at.get(months[start + i]) ?? rate;
    }
    return sum * (1 + (rate / 100) * (into / 12));
  });
}

/** Instant-access account: each month earns that month's rate. */
export function accountPath(rates: Monthly, from: string, months: string[]): number[] {
  const at = new Map(rates);
  const start = months.indexOf(from);
  if (start < 0) throw new Error(`no month ${from}`);
  let sum = 1, rate = 0;
  return months.slice(start).map((_, i) => {
    if (i) sum *= 1 + rate / 1200;
    rate = at.get(months[start + i]) ?? rate;
    return sum;
  });
}
