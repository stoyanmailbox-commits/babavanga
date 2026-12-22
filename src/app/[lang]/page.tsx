import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, ui, type Locale } from "@/lib/i18n";
import { getSeries } from "@/lib/data";
import { topics, type Topic } from "@/lib/topics";
import { yoy } from "@/lib/stats";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { Sparkline } from "@/components/Sparkline";
import { toneText } from "@/components/tone";

export default async function Hub({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";
  const live = topics.filter((t) => t.status === "live");
  const soon = topics.filter((t) => t.status === "soon");

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <section className="grid gap-8 pb-12 pt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:pt-16">
        <div className="space-y-5">
          <h1 className="t-display text-balance">{bg ? "България в числа. И какво следва." : "Bulgaria in numbers, and what comes next."}</h1>
          <p className="measure text-lg text-ink-muted">
            {bg
              ? "Официалната статистика на НСИ, подредена така, че да се чете. По всяка тема: какво е измерено, и какво най-вероятно предстои през следващата година."
              : "Official NSI statistics, laid out to be read. For every topic: what has been measured, and what most likely comes in the year ahead."}
          </p>
        </div>
        <Legend lang={lang} />
      </section>

      <section aria-labelledby="topics">
        <h2 id="topics" className="sr-only">
          {bg ? "Теми" : "Topics"}
        </h2>
        <ul>
          {live.map((t) => (
            <TopicRow key={t.slug} t={t} lang={lang} />
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className="t-h2">{bg ? "Следващи теми" : "Coming next"}</h2>
        <p className="measure mt-2 text-ink-muted">
          {bg ? "Добавяме ги една по една, със същия подход: ясни графики, източник и прогноза с честни граници." : "We are adding them one at a time, the same way: clear charts, the source, and a forecast with honest limits."}
        </p>
        <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {soon.map((t) => (
            <li key={t.slug}>
              <p className="font-bold text-ink-muted">{t.title[lang]}</p>
              <p className="t-small text-ink-muted">{t.question[lang]}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Legend({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  return (
    <figure className="rounded-2xl bg-surface p-5">
      <svg viewBox="0 0 260 70" className="w-full max-w-xs" aria-hidden>
        <path d="M6 58 L40 50 L70 54 L100 40 L130 44 L160 26 L176 22" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M176 22 L250 4 L250 40 Z" fill="var(--coral-fan)" />
        <circle cx="198" cy="18" r="3" fill="var(--coral)" />
        <circle cx="222" cy="14" r="4.2" fill="var(--coral)" />
        <circle cx="248" cy="10" r="5.4" fill="var(--coral)" />
      </svg>
      <figcaption className="t-small mt-3 space-y-1 text-ink-muted">
        <p>
          <b className="text-ink">{bg ? "Плътната линия" : "The solid line"}</b> {bg ? "е измереното от НСИ, БНБ и Евростат." : "is what NSI, BNB and Eurostat measured."}
        </p>
        <p>
          <b className="text-coral-text">{bg ? "Точките и ветрилото" : "The dots and the fan"}</b>{" "}
          {bg ? "са прогнозата: най-вероятното и обхватът, в който попада 8 от 10 пъти." : "are the forecast: the most likely value and the range it lands in 8 times out of 10."}
        </p>
      </figcaption>
    </figure>
  );
}

function TopicRow({ t, lang }: { t: Topic; lang: Locale }) {
  const s = t.headline ? getSeries(t.headline) : null;
  const bg = lang === "bg";
  const change = s ? yoy(s) : null;
  const f = s?.forecast;
  const level = t.headlineMode === "level";
  return (
    <li className="border-t border-line">
      <Link href={`/${lang}/${t.slug}/`} className="group grid items-center gap-x-8 gap-y-4 py-8 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,4fr)_minmax(0,2fr)_minmax(0,2fr)_auto]">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink-muted">{t.title[lang]}</p>
          <p className="t-h2 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{t.question[lang]}</p>
          {s && <p className="t-small text-ink-muted">{s.title[lang]}</p>}
        </div>
        {s && change !== null && (
          <div>
            <p className="t-small whitespace-nowrap text-ink-muted">
              {level ? "" : bg ? "за година до " : "year to "}
              {formatPeriod(s.observations.at(-1)!.period, lang)}
            </p>
            <p className={`text-3xl font-extrabold tracking-tight ${level ? "" : toneText(change)}`}>{level ? `${fmt(s.observations.at(-1)!.value, lang, 1)}%` : fmtPct(change, lang)}</p>
          </div>
        )}
        {f && (
          <div>
            <p className="t-small flex items-center gap-1.5 whitespace-nowrap text-coral-text">
              <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
              {ui.forecast[lang]} {formatPeriod(f.points.at(-1)!.period, lang)}
            </p>
            <p className={`text-3xl font-extrabold tracking-tight ${level ? "" : toneText(f.medianChangePct)}`}>{level ? `${fmt(f.points.at(-1)!.p50, lang, 1)}%` : fmtPct(f.medianChangePct, lang)}</p>
            <p className="t-small text-ink-muted">
              {bg ? "шанс за ръст" : "chance of a rise"} {fmt(f.probUp * 100, lang)}%
            </p>
          </div>
        )}
        {s && (
          <div className="hidden sm:block">
            <Sparkline obs={s.observations} forecast={f} last={s.freq === "M" ? 48 : 24} />
          </div>
        )}
      </Link>
    </li>
  );
}
