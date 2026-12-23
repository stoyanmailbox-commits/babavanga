import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrailLd } from "@/components/JsonLd";
import { TopicLinks } from "@/components/NextUp";
import { toneText } from "@/components/tone";
import { getTable } from "@/lib/data";
import { DISTRICT_PAGES, TOWNS_FROM } from "@/lib/districts";
import { fmt, fmtPct } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { DISTRICTS } from "@/lib/regions";
import { pageMeta, townsSeo } from "@/lib/seo";
import { topicBySlug } from "@/lib/topics";

export async function generateMetadata({ params }: PageProps<"/[lang]/population/municipalities">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "population/municipalities", townsSeo(lang)) : {};
}

export default async function Municipalities({ params }: PageProps<"/[lang]/population/municipalities">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", t = getTable("pop-municipality")!, now = t.periods.at(-1)!, then = TOWNS_FROM;
  const rows = t.rows
    .map((r) => ({ code: r.code, district: r.parent!, name: bg && r.name.bg === "Столична" ? "София (Столична)" : r.name[lang], now: r.values[now], change: r.values[then] ? (r.values[now] / r.values[then] - 1) * 100 : null }))
    .sort((a, b) => b.now - a.now);
  const big = rows.filter((r) => r.now >= 100_000).length, grew = rows.filter((r) => (r.change ?? 0) > 0).length, small = rows.at(-1)!;
  const slug = new Map(DISTRICT_PAGES.map((d) => [d.code, d.slug]));
  const th = "py-2 pl-3 text-right font-normal", td = "py-2 pl-3 text-right tabular-nums";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("population")!.title[lang], path: "population" }, { name: bg ? "Население по общини" : "Population by municipality", path: "population/municipalities" }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/population/`} className="text-ink-muted underline underline-offset-2">{topicBySlug("population")!.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{bg ? "Население по общини: от най-голямата до най-малката" : "Population by municipality, largest to smallest"}</h1>
        </div>
        <p className="measure text-lg">
          {bg
            ? `${big} от ${rows.length} общини имат поне 100 000 жители. От ${then} г. насам населението е нараснало в ${grew}. Най-малката е ${small.name} с ${fmt(small.now, lang)} души.`
            : `${big} of ${rows.length} municipalities have at least 100,000 people. Since ${then} the population has grown in ${grew}. The smallest is ${small.name}, with ${fmt(small.now, lang)} people.`}
        </p>
      </header>
      <table className="w-full max-w-3xl">
        <thead>
          <tr className="t-small border-b border-line align-bottom text-ink-muted">
            <th scope="col" className="w-10 py-2 text-left font-normal">№</th>
            <th scope="col" className="py-2 text-left font-normal">{bg ? "Община" : "Municipality"}</th>
            <th scope="col" className={th}>{bg ? `края на ${now} г.` : `end of ${now}`}</th>
            <th scope="col" className={th}>{bg ? `от ${then} г.` : `since ${then}`}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.code} className="border-b border-line">
              <td className="py-2 text-ink-muted tabular-nums">{i + 1}</td>
              <th scope="row" className="py-2 text-left font-semibold">
                {r.name}
                <Link href={`/${lang}/regions/${slug.get(r.district)}/`} className="t-small ml-2 font-normal text-ink-muted hover:underline">{DISTRICTS[r.district][lang]}</Link>
              </th>
              <td className={`${td} font-bold`}>{fmt(r.now, lang)}</td>
              <td className={`${td} ${toneText(r.change ?? 0)}`}>{r.change === null ? "–" : fmtPct(r.change, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="t-small measure mt-3 text-ink-muted">
        {bg ? "Сравняваме с 2022 г., защото по-старите числа не са поправени след преброяването. " : "We compare with 2022 because older figures were not corrected after the census. "}
        {bg ? "Общината включва града и селата около него, затова числото е по-голямо от населението на самия град. До името е областта. Източник: " : "A municipality is a town with the villages around it, so the figure is larger than the town alone. The district is next to the name. Source: "}
        <a className="underline underline-offset-2" href={t.source.url} target="_blank" rel="noreferrer">{t.source.name[lang]}</a>
      </p>
      <section className="space-y-5 pt-14">
        <h2 className="t-h1">{bg ? "Още за населението" : "More on population"}</h2>
        <TopicLinks lang={lang} slugs={["population", "family", "regions"]} />
      </section>
    </main>
  );
}
