"use client";
import { useState } from "react";
import { fmt, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { gross, net, type Payroll } from "@/lib/pay";
import { salaryCard } from "@/lib/share";
import { taxes } from "@/lib/tax";
import { Field } from "./Field";
import { Share } from "./Share";

/** Gross to take-home and back, with every deduction, under today's rules or the ones already passed. */
export function SalaryTool({ lang, rules, start }: { lang: Locale; rules: Payroll[]; start: number }) {
  const bg = lang === "bg";
  const [text, setText] = useState(String(start));
  const [mode, setMode] = useState<"gross" | "net">("gross");
  const [at, setAt] = useState(0);
  const r = rules[at];
  const n = Number(text.replace(",", ".")), amount = text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
  const before = amount === null ? null : mode === "gross" ? amount : gross(amount, r);
  const t = before === null ? null : taxes(before, { taxed: 0, fuel: 0 }, r);
  const eur = (v: number) => `€${fmt(v, lang, 2)}`;
  const swap = (to: "gross" | "net") => {
    if (to === mode) return;
    // the same pay, seen from the other side
    if (before !== null) setText(String(Math.round((to === "net" ? net(before, r) : before) * 100) / 100));
    setMode(to);
  };
  const tab = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${on ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-5">
        <div className="flex w-fit gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Каква сума въвеждате" : "Which amount you enter"}>
          <button type="button" aria-pressed={mode === "gross"} onClick={() => swap("gross")} className={tab(mode === "gross")}>{bg ? "Бруто" : "Gross"}</button>
          <button type="button" aria-pressed={mode === "net"} onClick={() => swap("net")} className={tab(mode === "net")}>{bg ? "Чисто (нето)" : "Take-home (net)"}</button>
        </div>
        <Field label={mode === "gross" ? (bg ? "Брутна заплата на месец" : "Gross pay a month") : bg ? "Чиста (нето) заплата на месец" : "Take-home pay a month"} value={text} onChange={setText} prefix="€" />
        {rules.length > 1 && (
          <div className="flex w-fit flex-wrap gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Правила" : "Rules"}>
            {rules.map((x, i) => (
              <button key={x.from} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={tab(i === at)}>
                {i ? (bg ? `от ${periodWords(x.from, lang)}` : `from ${periodWords(x.from, lang)}`) : bg ? "сега" : "now"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-5">
      <div aria-live="polite" className="space-y-5">
        {t === null || before === null ? (
          <p className="t-h1">{bg ? "Въведете заплата." : "Enter an amount."}</p>
        ) : (
          <>
            <div>
              <p className="text-lg">{mode === "gross" ? (bg ? "Чисто (нето) получавате" : "You take home") : bg ? "Брутната заплата е" : "Gross pay is"}</p>
              <p className="t-display">{eur(mode === "gross" ? t.net : before)}</p>
            </div>
            <dl className="max-w-lg divide-y divide-line border-y border-line">
              {[
                { name: bg ? "Брутна заплата" : "Gross pay", v: before, strong: true },
                { name: bg ? `Осигуровки за ваша сметка (${fmt(r.employee * 100, lang, 2)}%)` : `Your contributions (${fmt(r.employee * 100, lang, 2)}%)`, v: -t.employee },
                { name: bg ? `Данък (${fmt(r.tax * 100, lang)}% върху остатъка)` : `Income tax (${fmt(r.tax * 100, lang)}% of the rest)`, v: -t.income },
                { name: bg ? "Чисто (нето)" : "Take-home", v: t.net, strong: true },
                { name: bg ? "Осигуровки отгоре, плаща ги работодателят" : "Contributions on top, paid by the employer", v: t.employer },
                { name: bg ? "Общо струвате на работодателя" : "What you cost the employer", v: t.cost, strong: true },
              ].map((x) => (
                <div key={x.name} className={`flex justify-between gap-4 py-2.5 ${x.strong ? "font-bold" : ""}`}>
                  <dt>{x.name}</dt>
                  <dd className="whitespace-nowrap tabular-nums">{x.v < 0 ? "−" : ""}{eur(Math.abs(x.v))}</dd>
                </div>
              ))}
            </dl>
            {before > r.cap && <p className="measure text-ink-muted">{bg ? `Осигуровки се плащат само върху първите €${fmt(r.cap, lang)} от заплатата.` : `Contributions are paid only on the first €${fmt(r.cap, lang)} of pay.`}</p>}
          </>
        )}
      </div>
      {t && <Share lang={lang} card={salaryCard(lang, r)} />}
      </div>
    </div>
  );
}
