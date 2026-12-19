"use client";
import { useState } from "react";
import type { ForecastPoint } from "@/lib/forecast";
import type { Locale } from "@/lib/i18n";
import { fmt, formatPeriod } from "@/lib/format";
import { payment } from "@/lib/stats";

/** Monthly payment today vs. at the forecast rate range a year from now. */
export function MortgageCalculator({ lang, rate, ratePeriod, end }: { lang: Locale; rate: number; ratePeriod: string; end?: ForecastPoint }) {
  const [amount, setAmount] = useState(120000);
  const [years, setYears] = useState(30);
  const now = payment(amount, rate, years);
  const bg = lang === "bg";
  const field = "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-lg font-bold text-ink";
  return (
    <div className="grid gap-6 rounded-2xl bg-surface p-5 sm:p-7 md:grid-cols-2">
      <div className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm text-ink-muted">{bg ? "Размер на кредита, €" : "Loan amount, €"}</span>
          <input type="number" inputMode="numeric" min={5000} step={5000} value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} className={field} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-ink-muted">{bg ? `Срок: ${years} години` : `Term: ${years} years`}</span>
          <input type="range" min={5} max={35} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
        </label>
      </div>
      <div className="space-y-4" aria-live="polite">
        <div>
          <p className="text-sm text-ink-muted">
            {bg ? "Месечна вноска днес" : "Monthly payment today"} ({fmt(rate, lang, 2)}%, {formatPeriod(ratePeriod, lang)})
          </p>
          <p className="t-figure">€{fmt(now, lang)}</p>
        </div>
        {end && (
          <div>
            <p className="flex items-center gap-2 text-sm text-coral-text">
              <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
              {bg ? `При прогнозната лихва за ${formatPeriod(end.period, lang)}` : `At the forecast rate for ${formatPeriod(end.period, lang)}`}
            </p>
            <p className="text-2xl font-extrabold">
              €{fmt(payment(amount, end.p50, years), lang)}
              <span className="ml-2 text-sm font-semibold text-ink-muted">
                {bg ? "вероятно" : "likely"} €{fmt(payment(amount, end.p10, years), lang)}–€{fmt(payment(amount, end.p90, years), lang)}
              </span>
            </p>
          </div>
        )}
        <p className="t-small text-ink-muted">
          {bg
            ? "Средна лихва по нови жилищни кредити в България. Вашата оферта зависи от банката, доходите и самия имот."
            : "Average rate on new housing loans in Bulgaria. Your offer depends on the bank, your income and the property."}
        </p>
      </div>
    </div>
  );
}
