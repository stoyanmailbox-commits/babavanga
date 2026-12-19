import type { SeriesWithForecast } from "@/lib/series";
import type { Locale } from "@/lib/i18n";
import { fmt } from "@/lib/format";

export function Accuracy({ lang, series }: { lang: Locale; series: SeriesWithForecast[] }) {
  const isRate = (s: SeriesWithForecast) => s.kind === "rate";
  const rows = series
    .filter((s) => s.forecast?.backtest)
    .sort((a, b) => Number(isRate(a)) - Number(isRate(b)) || a.forecast!.backtest!.mape - b.forecast!.backtest!.mape);
  const bg = lang === "bg";
  const grade = (m: number) => (m < 6 ? (bg ? "добра" : "good") : m < 15 ? (bg ? "умерена" : "moderate") : bg ? "слаба" : "weak");
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-ink-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-4 font-semibold">{bg ? "Показател" : "Measure"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Средна грешка след 1 г." : "Typical miss after 1 yr"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Попадения в 80% лентата" : "Inside the 80% band"}</th>
            <th className="py-2 font-semibold">{bg ? "Надеждност" : "Reliability"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const b = s.forecast!.backtest!;
            return (
              <tr key={s.id} className="border-b border-line">
                <td className="py-2.5 pr-4">{s.title[lang]}</td>
                <td className="py-2.5 pr-4 text-right font-bold">
                  {isRate(s) ? `±${fmt(b.mae ?? 0, lang, 1)} ${bg ? "п.п." : "pp"}` : `±${fmt(b.mape, lang, 1)}%`}
                </td>
                <td className="py-2.5 pr-4 text-right">{fmt(b.coverage80 * 100, lang)}%</td>
                <td className="py-2.5">{isRate(s) ? grade(((b.mae ?? 0) / 0.25) * 6) : grade(b.mape)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="t-small mt-3 text-ink-muted">
        {bg
          ? "Средна абсолютна процентна грешка на прогнозата за една година напред, проверена в 12 момента от миналото."
          : "Mean absolute percentage error of the one-year-ahead forecast, checked at 12 points in the past."}
      </p>
    </div>
  );
}
