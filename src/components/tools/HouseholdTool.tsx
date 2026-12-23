"use client";
import { useMemo, useState } from "react";
import { fmt } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { shareBelow, valueAt, type Points } from "@/lib/pay";
import { Bars } from "../Bars";
import { Field } from "./Field";

/** OECD-modified scale, the one behind the official figures. */
const scale = (adults: number, kids: number) => 1 + 0.5 * (adults - 1) + 0.3 * kids;

export function HouseholdTool({ lang, points, income: typical }: { lang: Locale; /** two typical take-home pays */ income: number; points: Points }) {
  const bg = lang === "bg";
  const [text, setText] = useState(String(typical));
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(1);
  const values = useMemo(() => Array.from({ length: 100 }, (_, i) => valueAt(points, (i + 0.5) / 100) / 12), [points]);
  const n = Number(text.replace(",", "."));
  const income = text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
  const s = scale(adults, kids);
  const share = income === null ? null : shareBelow(points, (income * 12) / s);
  const you = share === null ? null : Math.max(0, Math.min(99, Math.floor(share * 100)));
  // official poverty line: 60% of the median
  const median = valueAt(points, 0.5) / 12, line = median * 0.6;
  const step = (label: string, v: number, set: (v: number) => void, min: number) => (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" disabled={v <= min} onClick={() => set(v - 1)} aria-label={`${label}: ${bg ? "по-малко" : "fewer"}`} className="grid size-10 place-items-center rounded-full border border-line text-xl font-bold transition-colors hover:bg-surface-2 disabled:opacity-35">−</button>
        <output className="w-6 text-center text-xl font-extrabold">{v}</output>
        <button type="button" disabled={v >= 10} onClick={() => set(v + 1)} aria-label={`${label}: ${bg ? "повече" : "more"}`} className="grid size-10 place-items-center rounded-full border border-line text-xl font-bold transition-colors hover:bg-surface-2 disabled:opacity-35">+</button>
      </span>
    </div>
  );
  return (
    <div className="space-y-10">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-end lg:gap-14">
        <div className="space-y-5">
          <Field label={bg ? "Всички доходи на дома за месец, на ръка" : "Everything the household takes home in a month"} value={text} onChange={setText} prefix="€" />
          {step(bg ? "Хора над 14 години" : "People aged 14 and over", adults, setAdults, 1)}
          {step(bg ? "Деца до 14 години" : "Children under 14", kids, setKids, 0)}
        </div>
        <div className="space-y-3" aria-live="polite">
          <p className="t-h1 text-balance">
            {you === null || share === null
              ? bg ? "Въведете дохода на дома." : "Enter the household's income."
              : share < 0.01
                ? bg ? "Домът ви е сред най-бедния 1% в България." : "Your household is among the poorest 1% in Bulgaria."
                : share >= 0.99
                  ? bg ? "Домът ви е сред най-заможния 1% в България." : "Your household is among the best-off 1% in Bulgaria."
                  : bg ? `Живеете по-добре от ${you} от всеки сто души.` : `You are better off than ${you} of every hundred people.`}
          </p>
          {income !== null && (
            <p className="measure text-lg">
              {bg
                ? `Доходът ви се равнява на €${fmt(income / s, lang)} на месец за човек, който живее сам. По средата са €${fmt(median, lang)}.`
                : `Your income equals €${fmt(income / s, lang)} a month for someone living alone. The middle is €${fmt(median, lang)}.`}
              {income / s < line && (bg ? ` Това е под линията на бедност от €${fmt(line, lang)}.` : ` That is below the poverty line of €${fmt(line, lang)}.`)}
            </p>
          )}
        </div>
      </div>
      <Bars
        values={values}
        you={you}
        onPick={(i) => setText(String(Math.round(values[i] * s)))}
        read={(i) => `${i === you ? (bg ? "Вие: " : "You: ") : ""}€${fmt(i === you && income !== null ? income / s : values[i], lang)}`}
        marks={[
          { at: shareBelow(points, line * 12), label: bg ? "линия на бедност" : "poverty line" },
          { at: 0.5 - 1e-9, label: bg ? "средата" : "middle" },
          { at: 1, label: bg ? "най-заможните" : "best off" },
        ]}
        height={240}
        label={bg ? "Сто души, подредени по доход на домакинството" : "A hundred people lined up by household income"}
      />
    </div>
  );
}
