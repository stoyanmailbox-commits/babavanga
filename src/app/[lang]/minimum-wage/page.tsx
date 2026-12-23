import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrailLd } from "@/components/JsonLd";
import { TopicLinks } from "@/components/NextUp";
import { getSeries, getTable } from "@/lib/data";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import { placeName } from "@/lib/europe";
import { isLocale } from "@/lib/i18n";
import { DECREED, minWageNext, minWageNow, minWages } from "@/lib/minwage";
import { net, payrollIn } from "@/lib/pay";
import { minWageSeo, pageMeta } from "@/lib/seo";
import { topicBySlug } from "@/lib/topics";
import { byYear } from "@/lib/years";

export async function generateMetadata({ params }: PageProps<"/[lang]/minimum-wage">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "minimum-wage", minWageSeo(lang)) : {};
}

export default async function MinimumWage({ params }: PageProps<"/[lang]/minimum-wage">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", now = minWageNow(), next = minWageNext(), all = minWages(), rules = payrollIn(next?.from ?? now.from);
  const eur = (v: number, d = 0) => `€${fmt(v, lang, d)}`;
  const average = new Map(byYear(getSeries("wage-month")!.observations, "M", "mean").filter((y) => !y.to).map((y) => [y.year, y.value]));
  const src = getTable("min-wage")!.source;
  const eu = getTable("min-wage-eu")!, euAt = eu.periods.at(-1)!, euYear = euAt.slice(0, 4);
  // a country that has not reported yet stays at its last amount
  const europe = eu.rows.map((r) => ({ code: r.code, v: r.values[euAt] ?? r.values[eu.periods[0]] })).sort((a, b) => b.v - a.v), ours = europe.find((r) => r.code === "BG")!.v;
  const main = next ?? now, decree = DECREED.find((d) => d.from === main.from);
  const th = "py-2 pl-3 text-right font-normal", td = "py-2 pl-3 text-right tabular-nums";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("wages")!.title[lang], path: "wages" }, { name: bg ? "Минимална заплата" : "Minimum wage", path: "minimum-wage" }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/wages/`} className="text-ink-muted underline underline-offset-2">{topicBySlug("wages")!.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{bg ? "Колко е минималната заплата?" : "What is the minimum wage in Bulgaria?"}</h1>
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-8">
          {[now, ...(next ? [next] : [])].map((w) => (
            <div key={w.from}>
              <p className="t-display">{eur(w.gross)}</p>
              <p className="text-lg font-bold">{w === next ? (bg ? `от 1 ${periodWords(w.from, lang)}` : `from 1 ${periodWords(w.from, lang)}`) : bg ? "сега, бруто на месец" : "now, gross a month"}</p>
              <p className="text-ink-muted">{bg ? `${eur(net(w.gross))} чисто (нето)` : `${eur(net(w.gross))} take-home`}{w.hour ? (bg ? `, ${eur(w.hour, 2)} на час` : `, ${eur(w.hour, 2)} an hour`) : ""}</p>
            </div>
          ))}
        </div>
        {next && (
          <p className="measure text-lg">
            {bg ? `Увеличението е ${eur(next.gross - now.gross)} бруто, или ${fmtPct((next.gross / now.gross - 1) * 100, lang)}. Чисто (нето) остават с ${eur(net(next.gross) - net(now.gross))} повече на месец.` : `The rise is ${eur(next.gross - now.gross)} gross, or ${fmtPct((next.gross / now.gross - 1) * 100, lang)}. Take-home goes up by ${eur(net(next.gross) - net(now.gross))} a month.`}
          </p>
        )}
        <p className="measure text-ink-muted">
          {bg
            ? `Чистата (нето) сума е след ${fmt(rules.employee * 100, lang, 2)}% осигуровки и 10% данък, за пълен работен ден на обикновен трудов договор и човек, роден след 1959 г.`
            : `Take-home is after ${fmt(rules.employee * 100, lang, 2)}% contributions and 10% tax, for full-time work on a standard contract and someone born after 1959.`}
        </p>
      </header>

      <section>
        <h2 className="t-h1">{bg ? "Минималната заплата по години" : "The minimum wage year by year"}</h2>
        <table className="mt-5 w-full max-w-3xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              <th scope="col" className="py-2 text-left font-normal">{bg ? "В сила от" : "In force from"}</th>
              <th scope="col" className={th}>{bg ? "Бруто на месец" : "Gross a month"}</th>
              <th scope="col" className={th}>{bg ? "Увеличение" : "Rise"}</th>
              <th scope="col" className={th}>{bg ? "Спрямо средната" : "Of the average"}</th>
            </tr>
          </thead>
          <tbody>
            {all.map((w, i) => ({ w, prev: all[i - 1], avg: average.get(w.from.slice(0, 4)) })).reverse().map(({ w, prev, avg }) => (
              <tr key={w.from} className="border-b border-line">
                <th scope="row" className="py-2 text-left font-semibold">{periodWords(w.from, lang)}</th>
                <td className={`${td} font-bold`}>{eur(w.gross)}</td>
                <td className={td}>{prev ? fmtPct((w.gross / prev.gross - 1) * 100, lang) : "–"}</td>
                <td className={td}>{avg ? `${fmt((w.gross / avg) * 100, lang)}%` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="t-small measure mt-3 text-ink-muted">
          {bg
            ? "Годините в левове са превърнати в евро. Статистиката отчита сумата към 1 януари и 1 юли, затова промяна през друг месец се вижда от следващата от двете дати. "
            : "Years in lev are converted to euro. The statistics record the amount on 1 January and 1 July, so a change in another month shows from the next of the two dates. "}
          {bg ? "Източници: " : "Sources: "}
          <a className="underline underline-offset-2" href={src.url} target="_blank" rel="noreferrer">{src.name[lang]} ({src.dataset})</a>
          {decree && <>, <a className="underline underline-offset-2" href={decree.url} target="_blank" rel="noreferrer">{decree.act[lang]}</a></>}
        </p>
      </section>

      <section className="pt-14">
        <h2 className="t-h1">{bg ? `Минималната заплата в Европа, ${euYear}` : `Minimum wages in Europe, ${euYear}`}</h2>
        <table className="mt-5 w-full max-w-2xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              <th scope="col" className="py-2 text-left font-normal">{bg ? "Държава" : "Country"}</th>
              <th scope="col" className={th}>{bg ? "Бруто на месец" : "Gross a month"}</th>
              <th scope="col" className={th}>{bg ? "Спрямо България" : "Against Bulgaria"}</th>
            </tr>
          </thead>
          <tbody>
            {europe.map((r) => (
              <tr key={r.code} className={`border-b border-line ${r.code === "BG" ? "bg-surface-2 font-bold" : ""}`}>
                <th scope="row" className="py-2 text-left font-semibold">{placeName(r.code, lang)}</th>
                <td className={`${td} font-bold`}>{eur(r.v)}</td>
                <td className={td}>{r.code === "BG" ? "–" : bg ? `${fmt(r.v / ours, lang, 1)} пъти` : `${fmt(r.v / ours, lang, 1)}×`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="t-small measure mt-3 text-ink-muted">
          {bg ? `Към 1 ${euAt.endsWith("S1") ? "януари" : "юли"}. ` : `On 1 ${euAt.endsWith("S1") ? "January" : "July"}. `}{bg ? "Австрия, Дания, Италия, Финландия и Швеция нямат обща минимална заплата по закон. Източник: " : "Austria, Denmark, Finland, Italy and Sweden have no general minimum wage in law. Source: "}
          <a className="underline underline-offset-2" href={eu.source.url} target="_blank" rel="noreferrer">{eu.source.name[lang]} ({eu.source.dataset})</a>.{" "}
          <Link href={`/${lang}/wages-europe/`} className="font-semibold text-ink underline underline-offset-2">{bg ? "Средните заплати в Европа" : "Average pay across Europe"}</Link>
        </p>
      </section>

      <section className="space-y-5 pt-14">
        <h2 className="t-h1">{bg ? "А вашата заплата?" : "And your own pay?"}</h2>
        <Link href={`/${lang}/tools/pay/`} className="t-h2 block rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">{bg ? "Вижте колко хора получават по-малко от вас" : "See how many people earn less than you"}</Link>
        <TopicLinks lang={lang} slugs={["wages", "prices", "living"]} />
      </section>
    </main>
  );
}
