"use client";
import { useState } from "react";
import { fmt, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { MAX_YEARS, maxHome, type Limits } from "@/lib/loan";
import { payment } from "@/lib/stats";
import { Slider } from "./Slider";

/** Income and savings → the dearest home within the central bank's limits, now and after they change. */
export function HomeTool({ lang, rate: average, limits, income: typical }: { lang: Locale; rate: number; /** two typical take-home pays */ income: number; limits: { now: Limits; next?: Limits } }) {
  const bg = lang === "bg";
  const [income, setIncome] = useState(typical);
  const [debts, setDebts] = useState(0);
  // with typical pay this gives a loan of about €140,000, the national average in 2026
  const [savings, setSavings] = useState(25000);
  const [years, setYears] = useState(MAX_YEARS);
  const [rate, setRate] = useState(average);
  const who = { income, debts, savings, rate, years };
  const now = maxHome(who, limits.now);
  const next = limits.next && maxHome(who, limits.next);
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const round = (v: number) => eur(Math.floor(v / 100) * 100);
  const rows = [{ l: limits.now, r: now }, ...(limits.next && next ? [{ l: limits.next, r: next }] : [])];
  const max = Math.max(...rows.map((x) => x.r.home), 1);
  const pct = (v: number) => `${fmt(v * 100, lang)}%`;

  return (
    <div className="space-y-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
        <div className="space-y-5">
          <Slider lang={lang} label={bg ? "Доход на дома за месец, на ръка" : "Household take-home income a month"} value={income} max={6000} limit={100000} step={50} onChange={setIncome} prefix="€" />
          <Slider lang={lang} label={bg ? "Вноски по други кредити за месец" : "Payments on other loans a month"} value={debts} max={1000} limit={100000} step={10} onChange={setDebts} prefix="€" />
          <Slider lang={lang} label={bg ? "Спестени пари за жилището" : "Savings for the home"} value={savings} max={150000} limit={5000000} step={1000} onChange={setSavings} prefix="€" />
          <Slider lang={lang} label={bg ? "Срок" : "Term"} value={years} min={5} max={MAX_YEARS} step={1} onChange={setYears} suffix={bg ? "години" : "years"} />
          <Slider lang={lang} label={bg ? "Лихва" : "Interest rate"} value={rate} min={1} max={8} step={0.1} onChange={setRate} limit={20} decimals={2} suffix="%" />
        </div>
        <div className="min-w-0 space-y-7">
          <div className="space-y-3" aria-live="polite">
            {now.loan > 0 ? (
              <>
                <p className="t-h2 text-balance">{bg ? "Най-скъпото жилище, за което правилата допускат кредит" : "The dearest home the rules allow a loan for"}</p>
                <p className="t-display">{round(now.home)}</p>
                <p className="measure text-lg">
                  {bg
                    ? `Кредит от ${round(now.loan)} и вашите ${eur(who.savings)}. Вноската е ${eur(now.payment)} на месец.`
                    : `A loan of ${round(now.loan)} plus your ${eur(who.savings)}. The payment is ${eur(now.payment)} a month.`}
                </p>
                <p className="measure text-ink-muted">
                  {now.stops === "income"
                    ? bg ? "Спира ви доходът: повече спестени пари помагат само със собствения си размер." : "Your income is the limit: more savings add only their own amount."
                    : bg
                      ? `Спират ви спестяванията: доходът ви стига за повече. С ${eur(Math.ceil(now.fullSavings / 100) * 100)} спестени бихте използвали целия си доход.`
                      : `Your savings are the limit: your income could carry more. With ${eur(Math.ceil(now.fullSavings / 100) * 100)} saved you would use all of it.`}
                </p>
              </>
            ) : (
              <p className="t-h1 text-balance">
                {who.savings === 0 ? (bg ? "Без собствени пари правилата не допускат кредит." : "The rules allow no loan without savings of your own.") : bg ? "Доходът ви не оставя място за нов кредит." : "Your income leaves no room for a new loan."}
              </p>
            )}
          </div>
          {now.loan > 0 && (
            <div className="space-y-5">
              {rows.map(({ l, r }, i) => (
                <div key={l.from} className="space-y-2">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="font-semibold">{i === 0 ? (bg ? "По сегашните правила" : "Under today's rules") : bg ? `От 1 ${formatPeriod(l.from, lang)}` : `From 1 ${formatPeriod(l.from, lang)}`}</span>
                    <b className="text-lg tabular-nums">{round(r.home)}</b>
                  </p>
                  <div className="h-6 overflow-hidden rounded-lg bg-surface-2" aria-hidden>
                    <div className="flex h-full gap-[2px] transition-[width] duration-300" style={{ width: `${((r.home / max) * 100).toFixed(2)}%` }}>
                      <span className="bg-series-2" style={{ flexGrow: who.savings, flexBasis: 0 }} />
                      <span className="bg-ink" style={{ flexGrow: r.loan, flexBasis: 0 }} />
                    </div>
                  </div>
                  <p className="t-small text-ink-muted">
                    {bg
                      ? `кредит до ${pct(l.ltv)} от цената, всички вноски до ${pct(l.dsti)} от дохода`
                      : `loan up to ${pct(l.ltv)} of the price, all payments up to ${pct(l.dsti)} of income`}
                  </p>
                </div>
              ))}
              <p className="t-small flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
                <span><i className="mr-2 inline-block size-3 rounded-[3px] bg-series-2" aria-hidden />{bg ? "ваши пари" : "your money"}</span>
                <span><i className="mr-2 inline-block size-3 rounded-[3px] bg-ink" aria-hidden />{bg ? "кредит" : "loan"}</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {now.loan > 0 && (
        <section className="space-y-5 border-t border-line pt-10">
          <h2 className="t-h2">{bg ? "Ако лихвата се вдигне" : "If the interest rate rises"}</h2>
          <table className="w-full max-w-2xl text-left">
            <thead className="t-small text-ink-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-semibold">{bg ? "Лихва" : "Rate"}</th>
                <th className="py-2 text-right font-semibold">{bg ? "Вноска" : "Payment"}</th>
                <th className="py-2 text-right font-semibold">{bg ? "От дохода, с другите кредити" : "Of income, with other loans"}</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3].map((up) => {
                const pay = payment(now.loan, rate + up, years);
                return (
                  <tr key={up} className="border-b border-line">
                    <th scope="row" className="py-2.5 font-semibold tabular-nums">{fmt(rate + up, lang, 2)}%</th>
                    <td className="py-2.5 text-right font-extrabold tabular-nums">{eur(pay)}</td>
                    <td className="py-2.5 text-right tabular-nums">{pct((pay + who.debts) / who.income)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="t-small measure text-ink-muted">{bg ? "При плаваща лихва вноската се мени през целия срок. Правилата гледат само вноската в началото." : "With a variable rate the payment changes throughout the term. The rules look only at the payment at the start."}</p>
        </section>
      )}
    </div>
  );
}
