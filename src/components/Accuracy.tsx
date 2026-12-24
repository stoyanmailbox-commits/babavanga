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
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Средна грешка" : "Average miss"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Вътре в границите" : "Inside the bounds"}</th>
            <th className="py-2 font-semibold">{bg ? "Надеждност" : "Reliability"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const b = s.forecast!.backtest!;
            return (
              <tr key={s.id} className="border-b border-line">
                <td className="py-2.5 pr-4">{s.title[lang]}</td>
                <td data-label={bg ? "Средна грешка" : "Average miss"} className="py-2.5 pr-4 text-right font-bold">
                  {isRate(s)
                    ? `±${fmt(b.mae ?? 0, lang, 1)} ${bg ? "п.п." : "pp"}`
                    : crossesZero(s)
                      ? `±${fmt(b.mae ?? 0, lang, 0)}`
                      : `±${fmt(b.mape, lang, 1)}%`}
                  {(s.forecastYears ?? 1) > 1 && <span className="ml-1 font-normal text-ink-muted">({s.forecastYears} {bg ? "г." : "yrs"})</span>}
                </td>
                <td data-label={bg ? "Вътре в границите" : "Inside the bounds"} className="py-2.5 pr-4 text-right">{Math.round(b.coverage80 * b.origins)} {bg ? "от" : "of"} {b.origins}</td>
                <td data-label={bg ? "Надеждност" : "Reliability"} className="py-2.5">{isRate(s) ? grade(((b.mae ?? 0) / 0.25) * 6) : crossesZero(s) ? "–" : grade(b.mape / Math.sqrt(s.forecastYears ?? 1))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="t-small mt-3 text-ink-muted">
        {bg
          ? "„Средна грешка“: с колко прогнозата се е разминавала с истината една година по-късно (или след толкова години, колкото пише в скобите). „Вътре в границите“: колко пъти истинското число е излязло между двете граници, които даваме. Целта е около 8 от 10. „п.п.“ значи процентни пунктове: от 5% до 6% е един пункт."
          : "“Average miss”: how far the forecast was from the truth a year later (or after the number of years in brackets). “Inside the bounds”: how many times the true number came out between the two bounds we give. The aim is about 8 out of 10. “pp” means percentage points: from 5% to 6% is one point."}
      </p>
    </div>
  );
}
