"use client";
import { useEffect, useState } from "react";
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { LEV } from "@/lib/pay";
import { moneyCard, readMoney } from "@/lib/share";
import { Field } from "./Field";
import { Share } from "./Share";

/** An amount from one month in the prices of another. */
export function MoneyThenTool({ lang, cpi }: { lang: Locale; cpi: [string, number][] }) {
  const bg = lang === "bg", first = cpi[0][0], last = cpi.at(-1)![0];
  const [text, setText] = useState("1000");
  const [lev, setLev] = useState(true);
  const [from, setFrom] = useState(`${Number(last.slice(0, 4)) - 10}-01`);
  const [to, setTo] = useState(last);
  // a link from someone else reopens their result
  useEffect(() => {
    const read = () => {
      const s = readMoney(location.hash, cpi.map(([p]) => p));
      if (!s) return;
      setText(String(s.amount));
      setLev(s.lev);
      setFrom(s.from);
      setTo(s.to);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, [cpi]);
  const n = Number(text.replace(",", ".")), amount = text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
  const at = (p: string) => cpi.find(([x]) => x === p)![1];
  const inLev = lev && from < "2026-01", ratio = at(to) / at(from);
  const years = (Number(to.slice(0, 4)) * 12 + Number(to.slice(5)) - Number(from.slice(0, 4)) * 12 - Number(from.slice(5))) / 12;
  const then = amount === null ? null : inLev ? amount / LEV : amount, now = then === null ? null : then * ratio;
  const money = (v: number, decimals = v < 100 ? 2 : 0) => `€${fmt(v, lang, decimals)}`;
  const years0 = [...new Set(cpi.map(([p]) => p.slice(0, 4)))].reverse();
  const clamp = (p: string) => (p > last ? last : p < first ? first : p);
  const month = (label: string, value: string, set: (p: string) => void) => (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex gap-2">
        <select aria-label={`${label}: ${bg ? "месец" : "month"}`} value={value.slice(5)} onChange={(e) => set(clamp(`${value.slice(0, 5)}${e.target.value}`))} className="field rounded-lg px-3 py-2.5 font-bold">
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => <option key={m} value={m}>{formatPeriod(`2020-${m}`, lang).split(" ")[0]}</option>)}
        </select>
        <select aria-label={`${label}: ${bg ? "година" : "year"}`} value={value.slice(0, 4)} onChange={(e) => set(clamp(`${e.target.value}${value.slice(4)}`))} className="field rounded-lg px-3 py-2.5 font-bold">
          {years0.map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
    </fieldset>
  );
  const tab = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${on ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-5">
        <Field label={bg ? `Сума${inLev ? " в левове" : " в евро"}` : `Amount in ${inLev ? "lev" : "euro"}`} value={text} onChange={setText} prefix={inLev ? undefined : "€"} />
        {from < "2026-01" && (
          <div className="flex w-fit gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Валута" : "Currency"}>
            <button type="button" aria-pressed={lev} onClick={() => setLev(true)} className={tab(lev)}>{bg ? "Левове" : "Lev"}</button>
            <button type="button" aria-pressed={!lev} onClick={() => setLev(false)} className={tab(!lev)}>{bg ? "Евро" : "Euro"}</button>
          </div>
        )}
        {month(bg ? "От" : "From", from, setFrom)}
        {month(bg ? "До" : "To", to, setTo)}
      </div>
      <div className="min-w-0 space-y-6">
      <div aria-live="polite" className="space-y-4">
        {from >= to ? (
          <p className="t-h1">{bg ? "Изберете по-късен месец в „До“." : "Pick a later month under “To”."}</p>
        ) : now === null || amount === null ? (
          <p className="t-h1">{bg ? "Въведете сума." : "Enter an amount."}</p>
        ) : (
          <>
            <p className="t-h2 text-balance">
              {bg
                ? `${inLev ? `${fmt(amount, lang)} лв.` : money(amount)} през ${periodWords(from, lang)} са купували колкото`
                : `${inLev ? `${fmt(amount, lang)} lev` : money(amount)} in ${periodWords(from, lang)} bought as much as`}
            </p>
            <p className="t-display">{money(now)}</p>
            <p className="measure text-lg">
              {bg ? `през ${periodWords(to, lang)} ` : `in ${periodWords(to, lang)}. `}
              {inLev && (bg ? `Това са ${fmt(now * LEV, lang)} лв. ` : `That is ${fmt(now * LEV, lang)} lev. `)}
              {bg ? `Цените са се променили общо с ` : `Prices changed by `}<b>{fmtPct((ratio - 1) * 100, lang)}</b>
              {years >= 1.5 ? (bg ? `, средно с ${fmtPct((ratio ** (1 / years) - 1) * 100, lang)} на година.` : ` in all, ${fmtPct((ratio ** (1 / years) - 1) * 100, lang)} a year on average.`) : "."}
            </p>
          </>
        )}
      </div>
      {from < to && amount !== null && <Share lang={lang} card={moneyCard(lang, { amount, lev: inLev, from, to }, ratio)} />}
      </div>
    </div>
  );
}
