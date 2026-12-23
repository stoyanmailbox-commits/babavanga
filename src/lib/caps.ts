// The most of a month's pay that social security is charged on, by the date each amount took effect.
import { BUILD_MONTH, LEV } from "./pay";

export type Cap = { from: string; value: number; /** as set in law, before the euro */ lev?: number };

/** From the yearly State Social Security Budget Acts. Add the next one here, and to the rules in pay.ts, once it is published. */
export const CAPS: Cap[] = [
  ...([["2013-01", 2200], ["2014-01", 2400], ["2015-01", 2600], ["2019-01", 3000], ["2022-04", 3400], ["2024-01", 3750], ["2025-04", 4130]] as const).map(([from, lev]) => ({ from, lev, value: lev / LEV })),
  { from: "2026-08", value: 2300 },
  { from: "2027-01", value: 2400 },
];
/** The lowest income the self-employed pay on. */
export const SELF_MIN = { from: "2027-01", value: 660 };
export const CAP_ACT = { url: "https://dv.parliament.bg/", bg: "Закон за бюджета на държавното обществено осигуряване за 2027 г., „Държавен вестник“, бр. 115 от 22 декември 2026 г.", en: "State Social Security Budget Act for 2027, State Gazette 115 of 22 December 2026" };

export const capNow = (month = BUILD_MONTH) => CAPS.findLast((c) => c.from <= month)!;
export const capNext = (month = BUILD_MONTH) => CAPS.find((c) => c.from > month) ?? null;
/** The amount to lead with, and the one it replaces. */
export function capChange(month = BUILD_MONTH) {
  const main = capNext(month) ?? capNow(month);
  return { main, before: CAPS[CAPS.indexOf(main) - 1] };
}
