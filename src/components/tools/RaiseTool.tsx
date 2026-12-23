"use client";
import { useMemo, useState } from "react";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { ui, type Locale } from "@/lib/i18n";
import { ForecastChart } from "../charts/ForecastChart";
import { toneText } from "../tone";
import { Field } from "./Field";

const num = (t: string) => {
  const n = Number(t.replace(",", "."));
  return t.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

/** Old pay carried forward with prices, against what the reader earns now. */
export function RaiseTool({ lang, cpi, wage, pay }: { lang: Locale; /** a typical pay today */ pay: number; cpi: [string, number][]; wage: [string, number][] }) {
  const bg = lang === "bg";
  const last = cpi.at(-1)![0];
  const years = [...new Set(cpi.map(([p]) => p.slice(0, 4)))].filter((y) => y >= "2005" && `${y}-01` < last).reverse();
  const start = String(Number(last.slice(0, 4)) - 3);
  // opens with a typical worker: today's middle pay, and what it was then if it moved with the average wage
  const [oldPay, setOld] = useState(() => String(Math.round((pay * wage.find(([p]) => p === `${start}-01`)![1]) / wage.at(-1)![1] / 10) * 10));
  const [newPay, setNew] = useState(String(pay));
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
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-5">
        <Field label={bg ? "Заплатата ви тогава" : "Your pay then"} value={oldPay} onChange={setOld} prefix="€" />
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
        <Field label={bg ? "Заплатата ви сега" : "Your pay now"} value={newPay} onChange={setNew} prefix="€" />
        <p className="t-small text-ink-muted">
          {bg ? "И двете бруто или и двете на ръка. За заплата отпреди 2026 г. разделете левовете на 1,95583." : "Both gross or both take-home. For pay before 2026, divide lev by 1.95583."}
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
  );
}
