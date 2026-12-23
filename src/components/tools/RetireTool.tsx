"use client";
import { useState } from "react";
import { fmt, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { FIXED_UNTIL, LATE, plan, required, toMonth, type Sex } from "@/lib/retire";
import { Slider } from "./Slider";

/** Birth date and years of contributions → the earliest retirement date and the years after it. */
export function RetireTool({ lang, today, left, lifeYear }: { lang: Locale; today: string; left: Record<Sex, Record<number, number>>; lifeYear: string }) {
  const bg = lang === "bg";
  const [year0, month0] = today.split("-").map(Number);
  const now = toMonth(year0, month0 - 1);
  const [sex, setSex] = useState<Sex>("F");
  const [year, setYear] = useState(1985);
  const [month, setMonth] = useState(5);
  const [paid, setPaid] = useState(17);
  const [gap, setGap] = useState(0);
  const born = toMonth(year, month);
  const maxPaid = Math.min(50, Math.max(0, Math.floor((now - born) / 12) - 15));
  const has = Math.min(paid, maxPaid);
  const p = plan(sex, born, has * 12, now, gap * 12);

  const years = (m: number) => {
    const y = Math.floor(m / 12), r = m % 12;
    const ys = bg ? `${y} ${y === 1 ? "година" : "години"}` : `${y} ${y === 1 ? "year" : "years"}`;
    const ms = bg ? `${r} ${r === 1 ? "месец" : "месеца"}` : `${r} ${r === 1 ? "month" : "months"}`;
    return r === 0 ? ys : y === 0 ? ms : `${ys} ${bg ? "и" : "and"} ${ms}`;
  };
  const unit = (y: number) => (bg ? (y === 1 ? "година" : "години") : y === 1 ? "year" : "years");
  const date = (t: number) => formatPeriod(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`, lang);
  // years of life left at that age, between whole ages
  const after = p && (() => {
    const a = Math.floor(p.age / 12), lo = left[sex][a], hi = left[sex][a + 1];
    return lo === undefined ? null : hi === undefined ? lo : lo + (hi - lo) * ((p.age % 12) / 12);
  })();
  const already = p?.at === now;
  const need = p && required(sex, Math.floor(p.at / 12));
  const strip = p && after !== null && [
    { name: bg ? "дотук" : "so far", m: now - born, color: "bg-ink-muted" },
    { name: bg ? "до пенсия" : "until retirement", m: p.at - now, color: "bg-ink" },
    { name: bg ? "в пенсия" : "in retirement", m: Math.round(after * 12), color: "bg-series-2" },
  ];
  const select = "field rounded-lg px-3 py-2.5 font-bold";

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-6">
        <div className="flex w-fit gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Пол" : "Sex"}>
          {(["F", "M"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={sex === s} onClick={() => setSex(s)} className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${sex === s ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
              {s === "F" ? (bg ? "Жена" : "Woman") : bg ? "Мъж" : "Man"}
            </button>
          ))}
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-semibold">{bg ? "Кога сте родени" : "When were you born"}</legend>
          <div className="flex gap-2">
            <select aria-label={bg ? "Месец" : "Month"} value={month} onChange={(e) => setMonth(Number(e.target.value))} className={select}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i}>{formatPeriod(`2020-${String(i + 1).padStart(2, "0")}`, lang).split(" ")[0]}</option>)}
            </select>
            <select aria-label={bg ? "Година" : "Year"} value={year} onChange={(e) => setYear(Number(e.target.value))} className={select}>
              {Array.from({ length: 49 }, (_, i) => year0 - 18 - i).map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
        </fieldset>
        <Slider lang={lang} label={bg ? "Осигурителен стаж досега" : "Years of contributions so far"} value={has} max={maxPaid} step={1} onChange={setPaid} suffix={unit(has)} />
        <Slider lang={lang} label={bg ? "Години без осигуровки оттук нататък" : "Years without contributions from now on"} value={gap} max={20} step={1} onChange={setGap} suffix={unit(gap)} />
        <p className="t-small text-ink-muted">{bg ? "Стажа си виждате в сайта на НОИ с персонален код." : "You can see your record on the National Social Security Institute's site with a personal code."}</p>
      </div>

      <div className="min-w-0 space-y-7">
        <div className="space-y-3" aria-live="polite">
          {!p || !need ? (
            <p className="t-h1 text-balance">{bg ? "Стажът няма да стигне за пенсия по общия ред." : "Your contributions will not be enough for a pension under the general rules."}</p>
          ) : (
            <>
              <p className="t-h2 text-balance">{already ? (bg ? "Вече имате право на пенсия" : "You can already retire") : bg ? "Най-рано можете да се пенсионирате през" : "The earliest you can retire is"}</p>
              {!already && <p className="t-display">{date(p.at)}</p>}
              {!already && (
                <p className="measure text-lg">
                  {bg ? `Ще сте на ${years(p.age)} и ви остават ${years(p.at - now)}.` : `You will be ${years(p.age)} old, ${years(p.at - now)} from now.`}
                </p>
              )}
              {p.rule === "late" ? (
                <p className="measure">
                  {p.age > LATE.age
                    ? bg
                      ? `След 67 са достатъчни ${years(LATE.paid)} стаж, но вие ги събирате чак тогава.`
                      : `After 67, ${years(LATE.paid)} of contributions are enough, but you reach them only then.`
                    : bg
                    ? `Стажът ви няма да стигне ${years(need.paid)}, затова чакате до 67, когато са достатъчни 15 години.`
                    : `Your contributions will not reach ${years(need.paid)}, so you wait until 67, when 15 years are enough.`}
                </p>
              ) : p.at > p.ageReached && !already ? (
                <p className="measure">
                  {bg
                    ? `Възрастта навършвате през ${date(p.ageReached)}, но дотогава стажът не стига ${years(need.paid)}.`
                    : `You reach the age in ${date(p.ageReached)}, but not yet the ${years(need.paid)} of contributions.`}
                </p>
              ) : null}
              {Math.floor(p.at / 12) > FIXED_UNTIL && (
                <p className="measure text-ink-muted">
                  {bg ? `След ${FIXED_UNTIL} г. законът връзва възрастта с продължителността на живота, така че може да се наложи да чакате повече.` : `After ${FIXED_UNTIL} the law ties the age to life expectancy, so you may have to wait longer.`}
                </p>
              )}
            </>
          )}
        </div>
        {strip && after !== null && (
          <div className="space-y-4">
            <div className="flex h-10 gap-[2px] overflow-hidden rounded-xl" aria-hidden>
              {strip.map((s) => <span key={s.name} className={`${s.color} transition-[flex-grow] duration-300`} style={{ flexGrow: s.m, flexBasis: 0 }} />)}
            </div>
            <dl className="grid gap-4 sm:grid-cols-3">
              {strip.map((s) => (
                <div key={s.name}>
                  <dt className="t-small text-ink-muted"><i className={`mr-2 inline-block size-3 rounded-[3px] ${s.color}`} aria-hidden />{s.name}</dt>
                  <dd className="text-2xl font-extrabold">{fmt(s.m / 12, lang)} {bg ? "г." : "yrs"}</dd>
                </div>
              ))}
            </dl>
            <p className="t-small measure text-ink-muted">
              {bg
                ? `Годините в пенсия са средното за ${sex === "F" ? "жените" : "мъжете"} на тази възраст, ако смъртността остане като през ${lifeYear} г.`
                : `Years in retirement are the average for ${sex === "F" ? "women" : "men"} of that age if mortality stays as in ${lifeYear}.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
