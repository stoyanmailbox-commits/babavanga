import { getSeries } from "@/lib/data";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { YEARLY } from "@/lib/seo";
import { topicBySlug } from "@/lib/topics";
import { byYear } from "@/lib/years";
import { Credit } from "./Credit";
import { polarity, toneText } from "./tone";

const OPEN = 10;

/** The topic's main figures year by year, as text: charts are drawings, which neither search engines nor screen readers can read. */
export function ByYear({ lang, slug }: { lang: Locale; slug: string }) {
  const bg = lang === "bg", h = topicBySlug(slug)!.headline;
  return (
    <section className="pt-14">
      <h2 className="t-h1">{bg ? "По години" : "Year by year"}</h2>
      <div className="mt-6 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {[{ id: h.series, how: YEARLY[slug]?.how ?? (h.sum12 ? ("sum" as const) : ("mean" as const)) }, ...(YEARLY[slug]?.also ?? [])].map(({ id, how }) => {
          const s = getSeries(id)!, rate = s.kind === "rate", index = id === h.series && h.mode === "change", good = polarity(id);
          const rows = byYear(s.observations, s.freq, how);
          const line = (r: (typeof rows)[number]) => {
            const c = r.before === null || (!rate && r.before <= 0) ? null : rate ? r.value - r.before : (r.value / r.before - 1) * 100;
            const text = c === null ? "–" : rate ? `${c > 0.049 ? "+" : c < -0.049 ? "−" : ""}${fmt(Math.abs(c), lang, 1)} ${bg ? "п.п." : "pp"}` : fmtPct(c, lang);
            const value = <td className="py-2 text-right tabular-nums font-bold">{fmt(r.value, lang, s.decimals ?? 0)}</td>;
            const change = <td className={`py-2 pl-4 text-right tabular-nums ${index ? "font-bold" : ""} ${toneText(c === null || Math.abs(c) < 0.05 ? 0 : c, good)}`}>{text}</td>;
            return (
              <tr key={r.year} className="border-b border-line">
                <th scope="row" className="py-2 pr-3 text-left font-semibold">
                  {r.year}
                  {r.to && <span className="t-small font-normal text-ink-muted"> {bg ? "до" : "to"} {periodWords(r.to, lang).replace(/ (на )?(of )?\d{4}( г\.)?$/, "")}</span>}
                </th>
                {value}
                {change}
              </tr>
            );
          };
          const head = (
            <thead>
              <tr className="t-small border-b border-line text-ink-muted">
                <th scope="col" className="py-2 text-left font-normal">{bg ? "Година" : "Year"}</th>
                <th scope="col" className="py-2 text-right font-normal">{s.unit[lang]}</th>
                <th scope="col" className="py-2 pl-4 text-right font-normal">{bg ? "за годината" : "in the year"}</th>
              </tr>
            </thead>
          );
          return (
            <div key={id} className="min-w-0">
              <h3 className="t-h2 mb-3">{s.title[lang]}</h3>
              <table className="w-full">{head}<tbody>{rows.slice(0, OPEN).map(line)}</tbody></table>
              {rows.length > OPEN && (
                <details className="mt-3">
                  <summary className="cursor-pointer py-2 text-sm font-bold">{bg ? `По-назад, до ${rows.at(-1)!.year} г.` : `Further back, to ${rows.at(-1)!.year}`}</summary>
                  <table className="w-full">{head}<tbody>{rows.slice(OPEN).map(line)}</tbody></table>
                </details>
              )}
              <p className="t-small mt-3 text-ink-muted">
                {s.freq !== "A" && (how === "mean" ? (bg ? "Средно за годината. " : "Average over the year. ") : how === "sum" ? (bg ? "Общо за годината. " : "Total for the year. ") : bg ? "В края на годината. " : "At the end of the year. ")}
                {rows[0].to && (bg ? "Незавършената година е сравнена със същите месеци на предишната. " : "The unfinished year is compared with the same months of the year before. ")}
                {bg ? "Източник: " : "Source: "}<Credit of={[id]} lang={lang} />
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
