/**
 * When someone can retire under the general rules (Social Insurance Code, art. 68, third work category).
 * Everything is counted in months: a date is year × 12 + month (0-11), an age is years × 12 + months.
 */
export type Sex = "F" | "M";
export const toMonth = (year: number, month: number) => year * 12 + month;

const AGE_65 = 65 * 12;
/** With at least 15 years of contributions, anyone can retire at 67. */
export const LATE = { age: 67 * 12, paid: 15 * 12 };
/** After this year the law ties the age to life expectancy, so it may rise further. */
export const FIXED_UNTIL = 2037;

/** Age and contributions required in a year. */
export function required(sex: Sex, year: number): { age: number; paid: number } {
  // contributions rose by two months a year and stopped in 2027
  const paid = (sex === "F" ? 37 : 40) * 12 - 2 * Math.max(0, 2027 - year);
  const age =
    sex === "M"
      ? Math.min(AGE_65, 64 * 12 + 9 + (year - 2026))
      : year <= 2029
        ? 63 * 12 - 2 * (2029 - year)
        : Math.min(AGE_65, 63 * 12 + 3 * (year - 2029));
  return { age, paid };
}

export type Plan = {
  /** month of retirement; `now` when already entitled */
  at: number;
  age: number;
  /** contributions by then */
  paid: number;
  /** by the general rule, or at 67 for want of contributions */
  rule: "general" | "late";
  /** when the age alone is reached: earlier than `at` when contributions hold things back */
  ageReached: number;
};

/** First month with both the age and the contributions. `gap`: months from now without contributions. Null if not by 85. */
export function plan(sex: Sex, born: number, paidNow: number, now: number, gap = 0): Plan | null {
  let ageReached: number | null = null;
  for (let t = born + 60 * 12; t <= born + 85 * 12; t++) {
    const need = required(sex, Math.floor(t / 12)), age = t - born;
    // once reached, the age stays reached even if the requirement rises in January
    if (ageReached === null && age >= need.age) ageReached = t;
    if (t < now) continue;
    const paid = paidNow + Math.max(0, t - now - gap);
    if (ageReached !== null && paid >= need.paid) return { at: t, age, paid, rule: "general", ageReached };
    if (ageReached !== null && age >= LATE.age && paid >= LATE.paid) return { at: t, age, paid, rule: "late", ageReached };
  }
  return null;
}
