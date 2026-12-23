"use client";
import { useState } from "react";
import { fmt, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { MAX_YEARS, maxHome, type Limits } from "@/lib/loan";
import { payment } from "@/lib/stats";
import { homeCard } from "@/lib/share";
import { inPlace, isAverage } from "@/lib/europe";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";
import { Share } from "./Share";
import { Slider } from "./Slider";

/** Income and savings → the dearest home within the central bank's limits, now and after they change. */
export function HomeTool({ lang, rate: average, limits, income: typical, europe }: { lang: Locale; /** average rates elsewhere in the euro area */ europe: { code: string; rate: number }[]; rate: number; /** two typical take-home pays */ income: number; limits: { now: Limits; next?: Limits } }) {
  const bg = lang === "bg";
  const [income, setIncome] = useState(typical);
  const [debts, setDebts] = useState(0);
  // with typical pay this gives a loan of about €140,000, the national average in 2026
  const [savings, setSavings] = useState(25000);
  const [years, setYears] = useState(MAX_YEARS);
  const [rate, setRate] = useState(average);
  /** false while the opening example is on screen */
  const own = income !== typical || savings !== 25000 || debts > 0;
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
          <Slider lang={lang} label={bg ? "Доход на дома за месец, чисто (нето)" : "Household take-home income a month"} value={income} max={6000} limit={100000} step={50} onChange={setIncome} prefix="€" />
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
          {now.loan > 0 && <Share lang={lang} card={homeCard(lang, own ? { years: now.home / (income * 12), loan: now.loan / now.home } : null)} />}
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
      {now.loan > 0 && <HomeEurope lang={lang} europe={europe} loan={now.loan} years={years} rate={rate} average={average} />}
    </div>
  );
}

/** The same loan at the interest rates of other euro-area countries. */
function HomeEurope({ lang, europe, loan, years, rate, average }: { lang: Locale; europe: { code: string; rate: number }[]; loan: number; years: number; /** the reader's */ rate: number; /** Bulgaria's */ average: number }) {
  const bg = lang === "bg";
  const [picked, setPicked] = useState<Picked>("EA");
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const pay = (r: number) => payment(loan, r, years), interest = (r: number) => pay(r) * years * 12 - loan;
  const mine = pay(rate);
  const c = europe.find((x) => x.code === picked);
  const place = c && inPlace(c.code, lang);
  const rows = europe.map((x) => ({ code: x.code, v: pay(x.rate) }));
  const countries = rows.filter((r) => !isAverage(r.code)), dearer = countries.filter((r) => r.v > mine).length;
  const more = (d: number, unit: string) => (Math.abs(d) < 0.5 ? (bg ? "колкото вашата" : "the same as yours") : bg ? `с ${eur(Math.abs(d))} ${d > 0 ? "повече" : "по-малко"} ${unit}` : `${eur(Math.abs(d))} ${d > 0 ? "more" : "less"} ${unit}`);
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <EuropePicker
        lang={lang}
        codes={europe.map((x) => x.code)}
        picked={picked}
        onPick={setPicked}
        title={bg ? "Същият кредит в друга държава" : "The same loan in another country"}
        hint={bg ? `Вашият кредит от ${eur(Math.floor(loan / 100) * 100)} за ${years} години, но със средната лихва в другата държава. Само държавите с евро.` : `Your loan of ${eur(Math.floor(loan / 100) * 100)} over ${years} years, at the other country's average rate. Euro countries only.`}
      />
      {picked === "ALL" && (
        <EuropeRanking
          lang={lang}
          title={bg ? `В ${dearer} от другите ${countries.length} държави вноската би била по-висока` : `In ${dearer} of the ${countries.length} other countries the payment would be higher`}
          text={bg ? "Месечна вноска за същия кредит и срок при средната лихва във всяка държава." : "Monthly payment on the same loan and term at each country's average rate."}
          rows={rows}
          mine={mine}
          show={eur}
          onPick={setPicked}
        />
      )}
      {c && (
        <EuropeCards
          cards={[
            {
              title: bg ? `Лихвата ${place}` : `The rate ${place}`,
              big: `${fmt(c.rate, lang, 2)}%`,
              text: bg ? `Средната по нови жилищни кредити. В България е ${fmt(average, lang, 2)}%.` : `The average on new home loans. In Bulgaria it is ${fmt(average, lang, 2)}%.`,
            },
            {
              title: bg ? "Вноската ви с тази лихва" : "Your payment at that rate",
              big: eur(pay(c.rate)),
              text: bg ? `Това е ${more(pay(c.rate) - mine, "на месец")}. Сега сметката ви е ${eur(mine)}.` : `That is ${more(pay(c.rate) - mine, "a month")}. Your figure now is ${eur(mine)}.`,
            },
            {
              title: bg ? "Лихви за целия срок" : "Interest over the whole term",
              big: eur(interest(c.rate)),
              text: bg
                ? `Толкова бихте платили на банката над самия кредит, ако лихвата не се промени за ${years} години. При вашата лихва са ${eur(interest(rate))}.`
                : `That is what you would pay the bank on top of the loan if the rate stayed the same for ${years} years. At your rate it is ${eur(interest(rate))}.`,
            },
          ]}
        />
      )}
      <p className="t-small measure text-ink-muted">
        {bg ? "Ниската лихва не е целият разказ: в някои държави тя е закована за 10 или 20 години, а у нас повечето кредити са с плаваща лихва и вноската може да се вдигне." : "A low rate is not the whole story: in some countries it is fixed for 10 or 20 years, while most loans here have a variable rate and the payment can rise."}
      </p>
    </section>
  );
}
