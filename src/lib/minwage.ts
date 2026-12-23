// The minimum wage: the official history, plus rates already decreed that the statistics do not carry yet.
import { getTable } from "./data";
import { BUILD_MONTH } from "./pay";

export type MinWage = { from: string; gross: number; hour?: number };

/** Council of Ministers decree 235, State Gazette 100 of 3 November 2026. Add the next one here when it is published. */
export const DECREED: (MinWage & { hour: number; url: string; act: { bg: string; en: string } })[] = [
  { from: "2027-01", gross: 660, hour: 3.98, url: "https://dv.parliament.bg/DVWeb/showMaterialDV.jsp?idMat=247238", act: { bg: "Постановление на МС, „Държавен вестник“, бр. 100 от 3 ноември 2026 г.", en: "Council of Ministers decree, State Gazette 100 of 3 November 2026" } },
];

/** Every change of the minimum wage, oldest first. The statistics give a figure for each half-year. */
export function minWages(): MinWage[] {
  const t = getTable("min-wage")!, v = t.rows[0].values;
  const past = t.periods
    .map((p) => ({ from: `${p.slice(0, 4)}-${p.endsWith("S1") ? "01" : "07"}`, gross: v[p] }))
    .filter((x) => !DECREED.some((d) => d.from <= x.from));
  return [...past, ...DECREED].filter((x, i, all) => !i || x.gross !== all[i - 1].gross);
}

export const minWageNow = (month = BUILD_MONTH) => minWages().findLast((x) => x.from <= month)!;
export const minWageNext = (month = BUILD_MONTH) => DECREED.find((x) => x.from > month) ?? null;
