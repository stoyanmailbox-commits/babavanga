"use client";
import { useMemo, useState } from "react";
import type { Forecast, Obs } from "@/lib/forecast";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { ForecastChart, type ForecastChartProps } from "./charts/ForecastChart";
import { toneText } from "./tone";

type Kind = "total" | "new" | "existing";
type CityData = { obs: Obs[]; forecast: Forecast | null; unit: string; sales: Obs | null };
export type City = { id: string; name: string } & Record<Kind, CityData>;

const yearsBack = (p: string, n: number) => `${Number(p.slice(0, 4)) - n}${p.slice(4)}`;

/** Six cities ranked by price growth; picking one shows its history and forecast. */
export function CityPrices({ lang, cities, cpi, labels }: { lang: Locale; cities: City[]; cpi: Record<string, number>; labels: ForecastChartProps["labels"] }) {
  const bg = lang === "bg";
  const [kind, setKind] = useState<Kind>("total");
  const [real, setReal] = useState(false);
  const [picked, setPicked] = useState(cities[0].id);
  const [since, setSince] = useState("2015");

  const latest = cities.map((c) => c[kind].obs.at(-1)!.period).sort().at(-1)!;
  const sinceYears = Array.from({ length: Number(latest.slice(0, 4)) - 2015 }, (_, i) => String(2015 + i));

  const rows = useMemo(() => {
    const cpiNow = cpi[latest];
    return cities
      .map((c) => {
        const d = c[kind];
        // in today's money: each quarter scaled by how much consumer prices have risen since
        const obs = real && cpiNow ? d.obs.filter((o) => cpi[o.period]).map((o) => ({ period: o.period, value: (o.value * cpiNow) / cpi[o.period] })) : d.obs;
        const at = (p: string) => obs.find((o) => o.period === p)?.value;
        const now = at(latest);
        const change = (p: string) => {
          const b = at(p);
          return now !== undefined && b !== undefined ? (now / b - 1) * 100 : null;
        };
        const sales = d.sales?.period === latest ? d.sales.value : null;
        return { id: c.id, name: c.name, d, obs, sales, year: change(yearsBack(latest, 1)), long: change(`${since}${latest.slice(4)}`) };
      })
      .sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity));
  }, [cities, kind, real, since, cpi, latest]);

  const sel = rows.find((r) => r.id === picked)!;
  const lastSel = sel.obs.at(-1)!;
  const ended = lastSel.period !== latest;
  const end = !real ? sel.d.forecast?.points.at(-1) : undefined;
  const pct = (v: number) => fmtPct((v / lastSel.value - 1) * 100, lang, 0);

  const pill = (on: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${on ? "bg-ink text-bg" : "border border-line text-ink-muted hover:text-ink"}`}
    >
      {label}
    </button>
  );
  const cell = (v: number | null) => <span className={`text-right tabular-nums ${v === null ? "text-ink-muted" : toneText(v)}`}>{v === null ? "–" : fmtPct(v, lang, 1)}</span>;
  const cols = "grid grid-cols-[minmax(0,1fr)_4.2rem_4.6rem_4.2rem] gap-2 px-2";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={bg ? "Вид жилища" : "Dwelling type"}>
          {pill(kind === "total", bg ? "Всички" : "All", () => setKind("total"))}
          {pill(kind === "new", bg ? "Нови" : "New", () => setKind("new"))}
          {pill(kind === "existing", bg ? "Стари" : "Existing", () => setKind("existing"))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} className="size-4 accent-[var(--ink)]" />
          {bg ? "Без инфлацията" : "Without inflation"}
        </label>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div>
          <div className={`${cols} items-end pb-2 text-xs text-ink-muted`}>
            <span>{formatPeriod(latest, lang)}</span>
            <span className="text-right">{bg ? "Цени за\u00a01\u00a0г." : "Prices, 1\u00a0yr"}</span>
            <label className="text-right">
              <span className="block">{bg ? "Цени от" : "Prices since"}</span>
              <select value={since} onChange={(e) => setSince(e.target.value)} className="field rounded px-1 py-0.5 font-bold">
                {sinceYears.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <span className="text-right">{bg ? "Сделки за\u00a01\u00a0г." : "Sales, 1\u00a0yr"}</span>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={r.id === picked}
                  onClick={() => setPicked(r.id)}
                  className={`${cols} w-full items-center py-3 text-left text-sm transition-colors ${r.id === picked ? "bg-surface-2" : "hover:bg-surface"}`}
                >
                  <span className={`leading-snug ${r.id === picked ? "font-extrabold" : "font-semibold"} ${r.id === "country" ? "text-ink-muted" : ""}`}>{r.name}</span>
                  <b className="text-right">{cell(r.year)}</b>
                  {cell(r.long)}
                  {cell(r.sales)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 space-y-3" aria-live="polite">
          <h4 className="text-lg font-extrabold">{sel.name}</h4>
          <p className="measure text-sm text-ink-muted">
            {ended ? (
              bg ? `НСИ не публикува този показател след ${formatPeriod(lastSel.period, lang)} поради ниска надеждност.` : `NSI has not published this figure since ${formatPeriod(lastSel.period, lang)} because of low reliability.`
            ) : real ? (
              bg ? "Цените в днешни пари. Прогнозата е само за цените с инфлацията, затова тук не се показва." : "Prices in today's money. The forecast covers prices including inflation, so it is not shown here."
            ) : end ? (
              <>
                <span className="forecast-dots mr-2" aria-hidden><i /><i /><i /></span>
                {bg ? `Прогноза за ${formatPeriod(end.period, lang)}: ` : `Forecast for ${formatPeriod(end.period, lang)}: `}
                <b className="text-ink">{pct(end.p50)}</b>
                {bg ? `, вероятно между ${pct(end.p10)} и ${pct(end.p90)}.` : `, likely between ${pct(end.p10)} and ${pct(end.p90)}.`}
                {sel.d.forecast?.backtest && (bg ? ` В миналото прогнозата се е разминавала средно с ${fmt(sel.d.forecast.backtest.mape, lang, 1)}%.` : ` In the past the forecast was off by ${fmt(sel.d.forecast.backtest.mape, lang, 1)}% on average.`)}
              </>
            ) : null}
          </p>
          <ForecastChart
            key={`${picked}-${kind}`}
            lang={lang}
            history={sel.obs}
            forecast={real || ended ? null : sel.d.forecast}
            unit={real ? (bg ? "индекс, днешни пари" : "index, today's money") : sel.d.unit}
            decimals={1}
            height={340}
            labels={labels}
          />
        </div>
      </div>
    </div>
  );
}
