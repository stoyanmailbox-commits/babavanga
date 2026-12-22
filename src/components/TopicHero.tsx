import type { Locale } from "@/lib/i18n";
import { headline } from "@/lib/cards";
import { formatPeriod } from "@/lib/format";
import type { Topic } from "@/lib/topics";
import { changeText } from "./SeriesPanel";
import { polarity, toneText } from "./tone";

const YEARS = [1, 5, 10, 20];

/** The question, the latest measured answer, and how it got there over 1, 5, 10 and 20 years. */
export function TopicHero({ t, lang, children }: { t: Topic; lang: Locale; children?: React.ReactNode }) {
  const bg = lang === "bg";
  const { s, obs, show } = headline(t, lang);
  const good = polarity(s.id);
  const measured = { ...s, observations: obs };
  const last = obs.at(-1)!;
  const changes = YEARS.flatMap((y) => {
    const c = changeText(measured, y, lang);
    return c ? [{ y, ...c }] : [];
  });
  const level = t.headline.mode === "level";
  const lead = changes[0];
  const rest = level ? changes : changes.slice(1);
  const over = (y: number) => (bg ? `за ${y} ${y === 1 ? "година" : "години"}` : `over ${y} ${y === 1 ? "year" : "years"}`);
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-ink-muted">{t.title[lang]}</p>
        <h1 className="t-h1 text-balance">{t.question[lang]}</h1>
      </div>
      <div className="space-y-1">
        <p className={`t-display ${level ? "" : toneText(lead?.v, good)}`}>{level || !lead ? show(last.value) : lead.text}</p>
        <p className="text-lg">
          {t.headline.label[lang]}
          {level ? "" : `, ${over(1)}`} <span className="text-ink-muted">({formatPeriod(last.period, lang)})</span>
        </p>
      </div>
      {rest.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {rest.map((c) => (
            <div key={c.y}>
              <dt className="t-small text-ink-muted">{over(c.y)}</dt>
              <dd className={`text-xl font-extrabold tracking-tight ${toneText(c.v, good)}`}>{c.text}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </div>
  );
}
