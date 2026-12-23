"use client";
import { useMemo, useState } from "react";
import { fmt } from "@/lib/format";
import { numberLocale, type Locale } from "@/lib/i18n";
import { net, shareBelow, valueAt } from "@/lib/pay";
import { EU_AVERAGE, inPlace, netIn } from "@/lib/europe";
import { payrollRate, taxes } from "@/lib/tax";
import type { TaxData } from "@/lib/tools";
import { Bars } from "../Bars";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";
import { Slider } from "./Slider";
import { Share } from "./Share";
import { usePay } from "./usePay";

/** Everything the state takes from one job, from the employer's payment to the till. */
export function TaxTool({ lang, data }: { lang: Locale; data: TaxData }) {
  const bg = lang === "bg";
  const { text, setText, mode, switchTo, amount, setGross, touched } = usePay(data.typical);
  const [taxed, setTaxed] = useState(60);
  const [fuel, setFuel] = useState(30);
  const workers = useMemo(() => Array.from({ length: 100 }, (_, i) => valueAt(data.points, (i + 0.5) / 100)), [data.points]);
  const rates = useMemo(() => workers.map((v) => payrollRate(v) * 100), [workers]);
  const t = amount === null ? null : taxes(amount, { taxed: taxed / 100, fuel });
  const you = amount === null ? null : Math.max(0, workers.findLastIndex((v) => v <= amount));
  // the reader thinks in euros; the share is what stays the same when the pay changes
  const spent = t ? (t.net * taxed) / 100 : 0;
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const pct = (v: number) => `${fmt(v * 100, lang)}%`;

  const parts = t && [
    { name: bg ? "Осигуровки от работодателя" : "Contributions paid by the employer", v: t.employer, color: "bg-ink" },
    { name: bg ? "Осигуровки от заплатата" : "Contributions taken from your pay", v: t.employee, color: "bg-ink-muted" },
    { name: bg ? "Данък върху дохода" : "Income tax", v: t.income, color: "bg-series-2" },
    { name: bg ? "ДДС в покупките" : "VAT in what you buy", v: t.vat, color: "bg-series-4" },
    { name: bg ? "Акциз в горивото" : "Excise in fuel", v: t.excise, color: "bg-series-3" },
    { name: bg ? "Остава за вас" : "Left for you", v: t.cost - t.total, color: "bg-surface-2" },
  ];
  // the day of an ordinary year by which this share of it has passed
  const until = t && new Intl.DateTimeFormat(numberLocale(lang), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, 0, Math.max(1, Math.round(t.rate * 365)))));
  const toState = t ? t.total - t.pension : 0;

  return (
    <div className="space-y-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label htmlFor="tax-pay" className="block text-sm font-semibold">{bg ? "Месечната ви заплата" : "Your monthly pay"}</label>
            <div className="flex items-stretch gap-3">
              <label className="field field-strong flex min-w-0 flex-1 cursor-text items-center rounded-xl px-4">
                <span className="text-xl font-extrabold text-ink-muted" aria-hidden>€</span>
                <input id="tax-pay" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ""))} className="w-full min-w-0 bg-transparent px-2 py-2.5 text-3xl font-extrabold tracking-tight outline-none" />
              </label>
              <div className="flex shrink-0 flex-col gap-0.5 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Бруто или нето" : "Gross or take-home"}>
                {(["gross", "net"] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => switchTo(m)} className={`flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${mode === m ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
                    {m === "gross" ? (bg ? "Бруто" : "Gross") : bg ? "Чисто (нето)" : "Take-home"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {t && (
            <Slider
              lang={lang}
              label={bg ? "Харчите за покупки с ДДС" : "You spend on things with VAT"}
              note={bg ? `${fmt(taxed, lang)}% от чистата (нето) заплата` : `${fmt(taxed, lang)}% of take-home`}
              value={spent}
              max={Math.max(1, Math.round(t.net))}
              step={10}
              onChange={(v) => setTaxed(Math.min(100, (v / t.net) * 100))}
              prefix="€"
            />
          )}
          <p className="t-small text-ink-muted">{bg ? "Без спестеното, наема, вноските по кредити, застраховките и лекарите." : "Leave out savings, rent, loan payments, insurance and doctors."}</p>
          <Slider lang={lang} label={bg ? "Гориво за месец" : "Fuel a month"} value={fuel} max={200} step={5} onChange={setFuel} limit={2000} suffix={bg ? "л" : "l"} />
        </div>

        <div className="min-w-0 space-y-6">
          <div className="space-y-3" aria-live="polite">
            {t ? (
              <>
                <p className="t-h2 text-balance">{bg ? "От всичко, което работодателят плаща за вас, за данъци и осигуровки отиват" : "Of everything your employer pays for you, taxes and contributions take"}</p>
                <p className="t-display">{pct(t.rate)}</p>
                <p className="measure text-lg">
                  {bg
                    ? `Това са ${eur(t.total)} от ${eur(t.cost)} на месец. Все едно работите за тях от 1 януари до ${until}.`
                    : `That is ${eur(t.total)} of ${eur(t.cost)} a month, as if you worked for them from 1 January to ${until}.`}
                </p>
                <Share
                  lang={lang}
                  tool="taxes"
                  text={
                    touched
                      ? bg ? `От това, което работодателят плаща за мен, ${pct(t.rate)} отиват за данъци и осигуровки. А при вас?` : `Of what my employer pays for me, ${pct(t.rate)} goes to taxes and contributions. And for you?`
                      : bg ? "Каква част от заплатата ви отива за данъци и осигуровки?" : "How much of your pay goes to taxes and contributions?"
                  }
                />
              </>
            ) : (
              <p className="t-h1">{bg ? "Въведете заплатата си." : "Enter your pay."}</p>
            )}
          </div>
          {parts && t && (
            <>
              <div className="flex h-10 gap-[2px] overflow-hidden rounded-xl" aria-hidden>
                {parts.map((p) => <span key={p.name} className={`${p.color} transition-[width] duration-300`} style={{ width: `${Math.max(0, (p.v / t.cost) * 100).toFixed(2)}%` }} />)}
              </div>
              <table className="w-full text-left">
                <tbody>
                  {parts.map((p) => (
                    <tr key={p.name} className="border-b border-line last:border-0 last:font-extrabold">
                      <th scope="row" className="py-2.5 pr-3 font-semibold"><i className={`mr-3 inline-block size-3 rounded-[3px] ${p.color}`} aria-hidden />{p.name}</th>
                      <td className="py-2.5 text-right font-extrabold tabular-nums">{eur(p.v)}</td>
                      <td className="w-16 py-2.5 text-right tabular-nums text-ink-muted">{pct(p.v / t.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="t-small measure text-ink-muted">
                {bg
                  ? `От осигуровките ${eur(t.pension)} не отиват в бюджета, а във вашата лична партида за втора пенсия.`
                  : `Of the contributions, ${eur(t.pension)} does not go to the state budget but to your own second-pension account.`}
              </p>
            </>
          )}
        </div>
      </div>

      <section className="space-y-5 border-t border-line pt-10">
        <h2 className="t-h2 text-balance">{bg ? "Най-високо платените дават по-малък дял" : "The best paid give a smaller share"}</h2>
        <p className="measure text-ink-muted">
          {bg
            ? `Осигуровки се плащат само върху първите ${eur(data.cap)} от заплатата. Над тях остава само данъкът от 10%. Тук са само осигуровките и данъкът върху дохода, без ДДС и акциз.`
            : `Contributions are paid only on the first ${eur(data.cap)} of pay. Above that only the 10% tax remains. This counts contributions and income tax, without VAT and excise.`}
        </p>
        <Bars
          values={rates}
          you={you}
          onPick={(i) => setGross(workers[i])}
          read={(i) => (i === you && amount !== null ? `${bg ? "Вие" : "You"}: ${fmt(payrollRate(amount) * 100, lang)}%` : `${bg ? "бруто" : "gross"} ${eur(workers[i])}: ${fmt(rates[i], lang)}%`)}
          dim="none"
          marks={[
            { at: 0, label: bg ? "най-ниско платените" : "lowest paid" },
            { at: 0.5 - 1e-9, label: bg ? "средата" : "middle" },
            { at: 1, label: bg ? "най-високо" : "highest" },
          ]}
          height={200}
          label={bg ? "Дял на осигуровките и данъка върху дохода при сто работещи, подредени по заплата" : "Share taken by contributions and income tax for a hundred workers lined up by pay"}
        />
      </section>

      {amount !== null && <TaxEurope lang={lang} data={data} amount={amount} />}

      {t && (
        <section className="space-y-5 border-t border-line pt-10">
          <h2 className="t-h2 text-balance">{bg ? `За какво отиват вашите ${eur(toState)} на месец` : `What your ${eur(toState)} a month pays for`}</h2>
          <ul className="space-y-3">
            {data.budget.map((b) => (
              <li key={b.name} className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[15rem_minmax(0,1fr)_4.5rem]">
                <span className="font-semibold leading-snug">{b.name}</span>
                <span className="h-3 rounded-full bg-surface-2 max-sm:col-span-2 max-sm:row-start-2" aria-hidden>
                  <span className="block h-full rounded-full bg-ink" style={{ width: `${((b.share / data.budget[0].share) * 100).toFixed(1)}%` }} />
                </span>
                <b className="text-right tabular-nums">{eur(toState * b.share)}</b>
              </li>
            ))}
          </ul>
          <p className="t-small measure text-ink-muted">
            {bg
              ? `Ако всяко ваше евро се делеше като целия бюджет през ${data.budgetYear} г. Без парите в личната ви партида.`
              : `If each of your euros were split like the whole budget in ${data.budgetYear}. The money in your own pension account is left out.`}
          </p>
        </section>
      )}
    </div>
  );
}

/** What other EU states take. */
function TaxEurope({ lang, data, amount }: { lang: Locale; data: TaxData; amount: number }) {
  const bg = lang === "bg";
  const [picked, setPicked] = useState<Picked>(EU_AVERAGE);
  const { countries, abroad } = data.europe;
  const pct = (v: number) => `${fmt(v, lang)}%`;
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const home = abroad.countries.BG;
  const c = countries.find((x) => x.code === picked);
  const place = c && inPlace(c.code, lang), figures = c && abroad.countries[c.code];
  const gross = c && valueAt(c.points, shareBelow(data.points, amount)), kept = c && gross ? netIn(c, gross) : 0;
  const rows = countries.map((x) => ({ code: x.code, v: abroad.countries[x.code].wedge }));
  const higher = rows.filter((r) => r.code !== EU_AVERAGE && r.v > home.wedge).length;
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <EuropePicker
        lang={lang}
        codes={countries.map((x) => x.code)}
        picked={picked}
        onPick={setPicked}
        title={bg ? "Колко взима държавата другаде" : "How much the state takes elsewhere"}
        hint={bg ? "Тук са само осигуровките и данъкът върху дохода, за човек без деца. ДДС и акцизът влизат единствено в сметката за всички данъци." : "This counts contributions and income tax only, for a person without children. VAT and excise are part of the figure for all taxes alone."}
      />
      {picked === "ALL" && (
        <EuropeRanking
          lang={lang}
          title={bg ? `В ${higher} от другите ${rows.length - 1} държави от труда се взима повече` : `In ${higher} of the ${rows.length - 1} other countries work is taxed more`}
          text={bg
            ? `Толкова отива за осигуровки и данък от всичко, което работодателят плаща за човек със заплата около две трети от средната (${abroad.year} г.).`
            : `This is the share of everything an employer pays that goes to contributions and tax, for a person on about two thirds of average pay (${abroad.year}).`}
          rows={rows}
          mine={home.wedge}
          me={bg ? "България" : "Bulgaria"}
          show={pct}
          onPick={setPicked}
        />
      )}
      {c && figures && gross && (
        <EuropeCards
          cards={[
            {
              title: bg ? `От труда ${place}` : `Taken from work ${place}`,
              big: pct(figures.wedge),
              text: bg
                ? `Толкова от парите, които работодателят плаща, отива за осигуровки и данък при заплата около две трети от средната. В България са ${pct(home.wedge)}.`
                : `That share of what the employer pays goes to contributions and tax, at about two thirds of average pay. In Bulgaria it is ${pct(home.wedge)}.`,
            },
            {
              title: bg ? `Човек на вашето място ${place}` : `Someone in your position ${place}`,
              big: pct((1 - kept / gross) * 100),
              text: bg
                ? `Толкова се удържа от брутната заплата: от ${eur(gross)} остават ${eur(kept)}. От вашата се удържат ${pct((1 - net(amount) / amount) * 100)}. Осигуровките, които плаща работодателят, не са в тази сметка.`
                : `That is taken out of gross pay: of ${eur(gross)}, ${eur(kept)} is left. From yours ${pct((1 - net(amount) / amount) * 100)} is taken. Contributions paid by the employer are not in this figure.`,
            },
            {
              title: bg ? `Всички данъци ${place}` : `All taxes ${place}`,
              big: bg ? `€${fmt(figures.all, lang)} от €100` : `€${fmt(figures.all, lang)} of €100`,
              text: bg
                ? `Толкова от всеки €100, изработени в страната, събира държавата с всички данъци и осигуровки, с ДДС и акцизите. В България събира €${fmt(home.all, lang)}.`
                : `Of every €100 the country produces, the state collects this much in all taxes and contributions, VAT and excise included. In Bulgaria it collects €${fmt(home.all, lang)}.`,
            },
          ]}
        />
      )}
    </section>
  );
}
