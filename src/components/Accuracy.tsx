import type { SeriesWithForecast } from "@/lib/series";
import type { Locale } from "@/lib/i18n";
import { fmt } from "@/lib/format";

export function Accuracy({ lang, series }: { lang: Locale; series: SeriesWithForecast[] }) {
  const isRate = (s: SeriesWithForecast) => s.kind === "rate";
  const crossesZero = (s: SeriesWithForecast) => s.observations.some((o) => o.value <= 0);
  const rows = series
    .filter((s) => s.forecast?.backtest && !s.unlisted && !s.projection)
    .sort((a, b) => Number(isRate(a)) - Number(isRate(b)) || a.forecast!.backtest!.mape - b.forecast!.backtest!.mape);
  const bg = lang === "bg";
  const grade = (m: number) => (m < 6 ? (bg ? "добра" : "good") : m < 15 ? (bg ? "умерена" : "moderate") : bg ? "слаба" : "weak");
  return (
    <div>
      <table className="stack-table w-full text-left text-sm [--stack:1.2fr_1.2fr_0.9fr]">
        <thead className="text-ink-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-4 font-semibold">{bg ? "Показател" : "Measure"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Типична грешка" : "Typical miss"}</th>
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
                <td data-label={bg ? "Типична грешка" : "Typical miss"} className="py-2.5 pr-4 text-right font-bold">
                  {isRate(s)
                    ? `±${fmt(b.mae ?? 0, lang, 1)} ${bg ? "п.п." : "pp"}`
                    : crossesZero(s)
                      ? `±${fmt(b.mae ?? 0, lang, 0)}`
                      : `±${fmt(b.mape, lang, 1)}%`}
                  {(s.forecastYears ?? 1) > 1 && <span className="ml-1 font-normal text-ink-muted">({s.forecastYears} {bg ? "г." : "yrs"})</span>}
                </td>
                <td data-label={bg ? "В 80% лентата" : "Inside 80% band"} className="py-2.5 pr-4 text-right">{fmt(b.coverage80 * 100, lang)}%</td>
                <td data-label={bg ? "Надеждност" : "Reliability"} className="py-2.5">{isRate(s) ? grade(((b.mae ?? 0) / 0.25) * 6) : crossesZero(s) ? "–" : grade(b.mape / Math.sqrt(s.forecastYears ?? 1))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="t-small mt-3 text-ink-muted">
        {bg
          ? "Средна грешка на прогнозата за една година напред (или за посочения хоризонт), проверена в до 12 момента от миналото. За показатели в проценти грешката е в процентни пунктове; за потоци, които минават през нулата, в брой."
          : "Average miss of the one-year-ahead forecast (or the horizon shown), checked at up to 12 points in the past. For percentages the miss is in percentage points; for flows that cross zero, in counts."}
      </p>
    </div>
  );
}
