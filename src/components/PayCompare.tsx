"use client";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { fmt } from "@/lib/format";

export type PayOption = { code: string; name: string; value: number };

/** Reader's gross monthly pay against the average for the country, a sector and a district. */
export function PayCompare({ lang, country, sectors, districts, period }: { lang: Locale; country: number; sectors: PayOption[]; districts: PayOption[]; period: string }) {
  const bg = lang === "bg";
  const [pay, setPay] = useState("1200");
  const [sector, setSector] = useState(sectors[0].code);
  const [district, setDistrict] = useState(districts[0].code);
  const v = Number(pay);
  const ok = pay !== "" && Number.isFinite(v) && v > 0;
  const s = sectors.find((x) => x.code === sector)!, d = districts.find((x) => x.code === district)!;
  const rows = [
    { key: "c", name: bg ? "Страната" : "Country", value: country },
    { key: "s", name: s.name, value: s.value },
    { key: "d", name: d.name, value: d.value },
  ];
  const max = Math.max(ok ? v : 0, ...rows.map((r) => r.value));
  const field = "w-full rounded-lg border border-line bg-surface px-3 py-2.5 font-bold text-ink";
  const diff = (avg: number) => {
    const p = Math.round((v / avg - 1) * 100);
    return p === 0 ? (bg ? "колкото средната" : "same as average") : p > 0 ? (bg ? `с ${p}% над средната` : `${p}% above average`) : bg ? `с ${-p}% под средната` : `${-p}% below average`;
  };
  return (
    <div className="grid gap-8 rounded-2xl bg-surface p-5 sm:p-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm text-ink-muted">{bg ? "Брутна месечна заплата, €" : "Gross monthly pay, €"}</span>
          <input type="number" inputMode="numeric" min={0} step={50} value={pay} onChange={(e) => setPay(e.target.value)} className={`${field} text-lg`} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-ink-muted">{bg ? "Дейност" : "Sector"}</span>
          <select value={sector} onChange={(e) => setSector(e.target.value)} className={field}>
            {sectors.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-ink-muted">{bg ? "Област" : "District"}</span>
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={field}>
            {districts.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select>
        </label>
        <p className="t-small text-ink-muted">{bg ? "Сметката става на вашето устройство. Нищо не се изпраща." : "Worked out on your device. Nothing is sent anywhere."}</p>
      </div>
      <div className="space-y-5" aria-live="polite">
        {rows.map((r) => (
          <div key={r.key}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-semibold">{r.name}: €{fmt(r.value, lang)}</span>
              {ok && <span className={`font-extrabold ${v >= r.value ? "text-good" : "text-ink-muted"}`}>{diff(r.value)}</span>}
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-surface-2" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-ink-muted/60" style={{ width: `${(r.value / max) * 100}%` }} />
              {ok && <span className="absolute -inset-y-1 w-1 rounded bg-ink" style={{ left: `calc(${(v / max) * 100}% - 4px)` }} />}
            </div>
          </div>
        ))}
        <p className="t-small text-ink-muted">
          {bg
            ? `Лентата е средната заплата, чертата е вашата. Средно за ${period}. Повечето хора получават под средната, защото малък брой много високи заплати я вдигат.`
            : `The bar is the average wage, the mark is yours. Average for ${period}. Most people earn less than the average, because a small number of very high salaries pull it up.`}
        </p>
      </div>
    </div>
  );
}
