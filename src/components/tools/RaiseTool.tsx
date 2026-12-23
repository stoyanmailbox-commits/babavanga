"use client";
import { useMemo, useState } from "react";
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import { ui, type Locale } from "@/lib/i18n";
import { raiseCard } from "@/lib/share";
import { ForecastChart } from "../charts/ForecastChart";
import { toneText } from "../tone";
import type { RaiseAbroad } from "@/lib/abroad";
import { EU_AVERAGE, inPlace } from "@/lib/europe";
import { EuropeCards, EuropePicker, EuropeRanking, type Card, type Picked } from "./Europe";
import { Field } from "./Field";
import { Share } from "./Share";

const num = (t: string) => {
  const n = Number(t.replace(",", "."));
  return t.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

/** Old pay carried forward with prices, against what the reader earns now. */
export function RaiseTool({ lang, cpi, wage, pay, europe }: { lang: Locale; europe: RaiseAbroad; /** a typical pay today */ pay: number; cpi: [string, number][]; wage: [string, number][] }) {
  const bg = lang === "bg";
  const last = cpi.at(-1)![0];
  const years = [...new Set(cpi.map(([p]) => p.slice(0, 4)))].filter((y) => y >= "2005" && `${y}-01` < last).reverse();
  const start = String(Number(last.slice(0, 4)) - 3);
  // opens with a typical worker: today's middle pay, and what it was then if it moved with the average wage
  const [oldPay, setOld] = useState(() => String(Math.round((pay * wage.find(([p]) => p === `${start}-01`)![1]) / wage.at(-1)![1] / 10) * 10));
  const [newPay, setNew] = useState(String(pay));
  /** which of the two are the reader's: with one still from the opening example the result is nobody's */
  const [typed, setTyped] = useState({ then: false, now: false });
  const own = typed.then && typed.now;
  const [year, setYear] = useState(start);
  const [month, setMonth] = useState("01");
  const from = `${year}-${month}` < last ? `${year}-${month}` : cpi.at(-2)![0];
  const a = num(oldPay), b = num(newPay);
  const labels = useMemo(() => ({ measured: bg ? "за да купувате същото" : "to buy the same", forecast: ui.forecast[lang], range80: "", range50: "" }), [bg, lang]);

  const path = useMemo(() => {
    const base = cpi.find(([p]) => p === from)![1];
    return a === null ? [] : cpi.filter(([p]) => p >= from).map(([period, v]) => ({ period, value: (a * v) / base }));
  }, [cpi, from, a]);
  const average = useMemo(() => {
    const w0 = wage.find(([p]) => p === from)?.[1];
    return a === null || !w0 ? null : { name: bg ? "ако растеше като средната заплата" : "had it grown like the average wage", obs: wage.filter(([p]) => p >= from).map(([period, v]) => ({ period, value: (a * v) / w0 })) };
  }, [wage, from, a, bg]);
  const need = path.at(-1)?.value;
  const real = need && b !== null ? (b / need - 1) * 100 : null;
  const inflation = a && need ? (need / a - 1) * 100 : null;
  const select = "field rounded-lg px-3 py-2.5 font-bold";

  return (
    <div className="space-y-14">
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-5">
        <Field label={bg ? "Заплатата ви тогава" : "Your pay then"} value={oldPay} onChange={(v) => { setOld(v); setTyped((t) => ({ ...t, then: true })); }} prefix="€" />
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-semibold">{bg ? "Кога беше това" : "When was that"}</legend>
          <div className="flex gap-2">
            <select aria-label={bg ? "Месец" : "Month"} value={month} onChange={(e) => setMonth(e.target.value)} className={select}>
              {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => (
                <option key={m} value={m}>{formatPeriod(`2020-${m}`, lang).split(" ")[0]}</option>
              ))}
            </select>
            <select aria-label={bg ? "Година" : "Year"} value={year} onChange={(e) => setYear(e.target.value)} className={select}>
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
        </fieldset>
        <Field label={bg ? "Заплатата ви сега" : "Your pay now"} value={newPay} onChange={(v) => { setNew(v); setTyped((t) => ({ ...t, now: true })); }} prefix="€" />
        <p className="t-small text-ink-muted">
          {bg ? "И двете бруто или и двете чисто (нето). За заплата отпреди 2026 г. разделете левовете на 1,95583." : "Both gross or both take-home. For pay before 2026, divide lev by 1.95583."}
        </p>
      </div>
      <div className="min-w-0 space-y-6">
        <div aria-live="polite" className="space-y-3">
          {real === null || need === undefined || inflation === null ? (
            <p className="t-h1">{bg ? "Попълнете и двете заплати." : "Fill in both amounts."}</p>
          ) : (
            <>
              <p className="t-h1 text-balance">
                {Math.abs(real) < 0.5
                  ? bg ? "Заплатата ви върви наравно с цените." : "Your pay has kept level with prices."
                  : real > 0
                    ? bg ? "Да. Днес можете да купите повече." : "Yes. You can buy more today."
                    : bg ? "Не. Днес можете да купите по-малко." : "No. You can buy less today."}
              </p>
              <p className={`t-display ${toneText(Math.abs(real) < 0.05 ? 0 : real)}`}>{fmtPct(real, lang)}</p>
              <p className="measure text-lg">
                {bg
                  ? `От ${formatPeriod(from, lang)} до ${formatPeriod(last, lang)} цените са се променили с ${fmtPct(inflation, lang)}. За да купувате същото, ви трябват €${fmt(need, lang)}.`
                  : `From ${formatPeriod(from, lang)} to ${formatPeriod(last, lang)} prices changed by ${fmtPct(inflation, lang)}. To buy the same you need €${fmt(need, lang)}.`}
                {average && average.obs.length > 0 && (bg ? ` Ако беше растяла като средната заплата, щеше да е €${fmt(average.obs.at(-1)!.value, lang)}.` : ` Had it grown like the average wage, it would be €${fmt(average.obs.at(-1)!.value, lang)}.`)}
              </p>
            </>
          )}
        </div>
        {real !== null && inflation !== null && a !== null && b !== null && <Share lang={lang} card={raiseCard(lang, own ? { real, prices: inflation, pay: (b / a - 1) * 100, from } : null)} />}
        {path.length > 1 && (
          <div>
            <p className="t-small mb-2 flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
              <span className="flex items-center gap-2"><i className="block h-[3px] w-5 rounded bg-ink" /> {labels.measured}</span>
              {average && <span className="flex items-center gap-2"><i className="block w-5 border-t-2 border-dashed border-series-2" /> {average.name}</span>}
            </p>
            <ForecastChart lang={lang} history={path} unit="€" decimals={0} height={280} labels={labels} reference={average ?? undefined} />
          </div>
        )}
      </div>
    </div>
    {a !== null && b !== null && inflation !== null && <RaiseEurope lang={lang} europe={europe} from={from} was={a} is={b} inflation={inflation} />}
    </div>
  );
}

const monthNo = (p: string) => Number(p.slice(0, 4)) * 12 + Number(p.slice(5)) - 1;
const quarterNo = (p: string) => Number(p.slice(0, 4)) * 4 + Number(p.slice(6)) - 1;

/** The same raise where prices moved differently, and what happened to pay there. */
function RaiseEurope({ lang, europe, from, was, is, inflation }: { lang: Locale; europe: RaiseAbroad; from: string; was: number; is: number; /** in Bulgaria, % */ inflation: number }) {
  const bg = lang === "bg";
  const [picked, setPicked] = useState<Picked>(EU_AVERAGE);
  const start = monthNo(from) - monthNo(europe.from);
  type C = RaiseAbroad["countries"][number];
  const prices = (c: C) => (c.prices.at(-1)! / c.prices[start] - 1) * 100;
  /** pay and prices from the quarter of the old pay to the newest one with wages; null if there is no such span */
  const pay = (c: C) => {
    const q0 = Math.floor(monthNo(from) / 3) - quarterNo(europe.quarter), q1 = c.wages.findLastIndex((v) => v !== null);
    const w0 = c.wages[q0], w1 = c.wages[q1];
    if (q1 <= q0 || !w0 || !w1) return null;
    // the middle month of each quarter stands for it
    const month = (q: number) => c.prices[(quarterNo(europe.quarter) + q) * 3 + 1 - monthNo(europe.from)];
    return { wages: (w1 / w0 - 1) * 100, buys: ((w1 / w0) / (month(q1) / month(q0)) - 1) * 100 };
  };
  const pct = (v: number) => fmtPct(v, lang);
  const abroad = europe.countries.filter((c) => c.code !== "BG" && start < c.prices.length - 1), home = europe.countries.find((c) => c.code === "BG")!;
  const c = abroad.find((x) => x.code === picked);
  const place = c && inPlace(c.code, lang);
  const buys = (p: number) => ((is / was) / (1 + p / 100) - 1) * 100;
  const change = (v: number) => (Math.abs(v) < 0.05 ? (bg ? "точно толкова" : "exactly as much") : bg ? `с ${fmt(Math.abs(v), lang, 1)}% ${v > 0 ? "повече" : "по-малко"}` : `${fmt(Math.abs(v), lang, 1)}% ${v > 0 ? "more" : "less"}`);
  if (!abroad.length) return null;
  const rows = abroad.map((x) => ({ code: x.code, v: prices(x) }));
  const lower = rows.filter((r) => r.code !== EU_AVERAGE && r.v < inflation).length;
  const cards: Card[] = [];
  if (c) {
    const there = prices(c), wages = pay(c), ours = pay(home);
    cards.push(
      {
        title: bg ? `Цените ${place}` : `Prices ${place}`,
        big: pct(there),
        text: bg ? `С толкова са се променили от ${periodWords(from, lang)} досега. В България промяната е ${pct(inflation)}.` : `That is the change since ${periodWords(from, lang)}. In Bulgaria it is ${pct(inflation)}.`,
      },
      {
        title: bg ? `Вашето увеличение ${place}` : `Your raise ${place}`,
        big: pct(buys(there)),
        text: bg
          ? `Заплатата ви се е променила с ${pct((is / was - 1) * 100)}. При цените там днес щяхте да купувате ${change(buys(there))} от преди. В България купувате ${change(buys(inflation))}.`
          : `Your pay changed by ${pct((is / was - 1) * 100)}. With prices there you would now buy ${change(buys(there))} than before. In Bulgaria you buy ${change(buys(inflation))}.`,
      },
    );
    if (wages && ours)
      cards.push({
        title: bg ? `Заплатите ${place}` : `Pay ${place}`,
        big: pct(wages.wages),
        text: bg
          ? `Толкова е средната промяна в заплатите за час. След като отчетем цените, хората там купуват ${change(wages.buys)} от преди. В България заплатите са се променили с ${pct(ours.wages)} и хората купуват ${change(ours.buys)}.`
          : `That is the average change in hourly pay. After prices, people there buy ${change(wages.buys)} than before. In Bulgaria pay changed by ${pct(ours.wages)} and people buy ${change(ours.buys)}.`,
      });
  }
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <EuropePicker
        lang={lang}
        codes={abroad.map((x) => x.code)}
        picked={picked}
        onPick={setPicked}
        title={bg ? "А в другите държави?" : "And in other countries?"}
        hint={bg ? "Промените са в парите на всяка държава, за същото време като при вас." : "Changes are in each country's own money, over the same time as yours."}
      />
      {picked === "ALL" && (
        <EuropeRanking
          lang={lang}
          title={bg ? `В ${lower} от другите ${rows.length - 1} държави цените са се вдигнали по-малко` : `In ${lower} of the ${rows.length - 1} other countries prices rose less`}
          text={bg ? `Промяна на цените от ${periodWords(from, lang)} досега.` : `Change in prices since ${periodWords(from, lang)}.`}
          rows={rows}
          mine={inflation}
          me={bg ? "България" : "Bulgaria"}
          show={pct}
          onPick={setPicked}
        />
      )}
      {c && <EuropeCards cards={cards} />}
    </section>
  );
}
