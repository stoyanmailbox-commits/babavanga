import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { DistrictLinks } from "@/components/DistrictLinks";
import { TrailLd } from "@/components/JsonLd";
import { toneText } from "@/components/tone";
import { getSeries, getTable } from "@/lib/data";
import { DISTRICT_PAGES, districtBySlug, districtHomes, districtName, districtPay, districtTowns, districtYears } from "@/lib/districts";
import { fmt, fmtPct, ordinal, periodWords } from "@/lib/format";
import { isLocale, locales } from "@/lib/i18n";
import { net } from "@/lib/pay";
import { districtSeo, pageMeta } from "@/lib/seo";
import { districtData } from "@/lib/tools";
import { topicBySlug } from "@/lib/topics";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => DISTRICT_PAGES.map((d) => ({ lang, district: d.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/regions/[district]">): Promise<Metadata> {
  const { lang, district } = await params;
  const d = districtBySlug(district);
  return d && isLocale(lang) ? pageMeta(lang, `regions/${district}`, districtSeo(d.code, lang)) : {};
}

export default async function DistrictPage({ params }: PageProps<"/[lang]/regions/[district]">) {
  const { lang, district } = await params;
  const d = districtBySlug(district);
  if (!isLocale(lang) || !d) notFound();
  const bg = lang === "bg", { code } = d, name = districtName(code, lang), low = code.toLowerCase();
  const pay = districtPay(code), years = districtYears(code), towns = districtTowns(code, lang), homes = districtHomes(code);
  const country = getSeries("wage-month")!.observations.slice(-3).reduce((a, o) => a + o.value, 0) / 3;
  const data = districtData(lang), more = data.metrics.filter((m) => m.id !== "wage");
  const place = (r: number) => (bg ? `${ordinal(r)} място от ${pay.of}` : `${r} of ${pay.of}`);
  const eur = (v: number | null) => (v === null ? "–" : `€${fmt(v, lang)}`);
  const gap = Math.round((pay.value / country - 1) * 100);
  const wages = getTable("wage-district")!.source, incomes = getTable("income-district")!.source;
  const th = "py-2 pl-3 text-right font-normal", td = "py-2 pl-3 text-right tabular-nums";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("regions")!.title[lang], path: "regions" }, { name, path: `regions/${district}` }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/regions/`} className="text-ink-muted underline underline-offset-2">{topicBySlug("regions")!.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{bg ? `${name}: заплати, доходи и население` : `${name}: pay, incomes and population`}</h1>
        </div>
        <div className="space-y-1">
          <p className="t-display">{eur(pay.value)}</p>
          <p className="text-lg">{bg ? "средна брутна заплата на месец" : "average gross pay a month"} <span className="text-ink-muted">({bg ? "трите месеца до" : "three months to"} {periodWords(pay.to, lang)})</span></p>
        </div>
        <p className="measure text-lg">
          {bg
            ? `Това са около ${eur(net(pay.value))} чисто (нето). Областта е на ${place(pay.rank)} по заплати. ${gap === 0 ? `Средната за страната е същата: ${eur(country)}.` : `Средната за страната е ${eur(country)}, тоест тук е с ${Math.abs(gap)}% по-${gap > 0 ? "висока" : "ниска"}.`}`
            : `That is about ${eur(net(pay.value))} take-home. The district ranks ${place(pay.rank)} on pay. ${gap === 0 ? `The national average is the same: ${eur(country)}.` : `The national average is ${eur(country)}, so pay here is ${Math.abs(gap)}% ${gap > 0 ? "higher" : "lower"}.`}`}
        </p>
      </header>

      <section>
        <h2 className="t-h1">{bg ? "Сред 28-те области" : "Among the 28 districts"}</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((m) => {
            const v = m.values[code], rank = 1 + Object.values(m.values).filter((x) => x > v).length;
            return (
              <div key={m.id} className="border-t border-line pt-3">
                <dt className="font-bold first-letter:uppercase">{m.name}</dt>
                <dd className="text-3xl font-extrabold tracking-tight">{m.format === "change" ? fmtPct(v, lang, 0) : m.format === "eur" ? eur(v) : fmt(v, lang, 1)}</dd>
                <dd className="t-small text-ink-muted">{m.detail}</dd>
                <dd className="t-small font-semibold">{place(rank)}</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <section className="pt-14">
        <h2 className="t-h1">{bg ? "По години" : "Year by year"}</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[34rem]">
            <thead>
              <tr className="t-small border-b border-line align-bottom text-ink-muted">
                <th scope="col" className="py-2 text-left font-normal">{bg ? "Година" : "Year"}</th>
                <th scope="col" className={th}>{bg ? "Заплата, бруто на месец" : "Pay, gross a month"}</th>
                <th scope="col" className={th}>{bg ? "Медианен доход за година" : "Median income a year"}</th>
                <th scope="col" className={th}>{bg ? "БВП на човек" : "GDP per person"}</th>
                <th scope="col" className={th}>{bg ? "Население на 1 януари" : "Population on 1 January"}</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year} className="border-b border-line">
                  <th scope="row" className="py-2 text-left font-semibold">{y.year}{y.to ? "*" : ""}</th>
                  <td className={`${td} font-bold`}>{eur(y.pay)}</td>
                  <td className={td}>{eur(y.income)}</td>
                  <td className={td}>{eur(y.gdp)}</td>
                  <td className={td}>{y.people === null ? "–" : fmt(y.people, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="t-small measure mt-3 text-ink-muted">
          {years[0].to && (bg ? `* Заплатата е средна за месеците до ${periodWords(years[0].to, lang)} ` : `* Pay is the average of the months to ${periodWords(years[0].to, lang)}. `)}
          {bg ? "Медианният доход е този точно по средата: половината хора в областта живеят с повече, половината с по-малко. Отчита се, че хората в един дом делят разходите си. " : "Median income is the one exactly in the middle: half the people in the district live on more, half on less. It allows for people in one home sharing costs. "}
          {bg ? "Източници: " : "Sources: "}
          {[wages, incomes].map((s) => <span key={s.url}><a className="underline underline-offset-2" href={s.url} target="_blank" rel="noreferrer">{s.name[lang]} ({s.dataset})</a>, </span>)}
          <Credit of={[`reg-gdp-${low}`, `pop-district-${low}`]} lang={lang} />
        </p>
      </section>

      {homes && (
        <section className="space-y-4 pt-14">
          <h2 className="t-h1">{bg ? `Цени на имотите ${homes.city.in.bg}` : `House prices ${homes.city.in.en}`}</h2>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            {([[1, homes.year], [5, homes.five], [10, homes.ten]] as const).map(([n, v]) => v !== null && (
              <div key={n}>
                <dt className="t-small text-ink-muted">{bg ? `за ${n} ${n === 1 ? "година" : "години"}` : `over ${n} ${n === 1 ? "year" : "years"}`}</dt>
                <dd className="text-3xl font-extrabold tracking-tight">{fmtPct(v, lang)}</dd>
              </div>
            ))}
          </dl>
          <p className="measure text-ink-muted">
            {bg ? `Към ${periodWords(homes.period, lang)}, всички жилища. ` : `As of ${periodWords(homes.period, lang)}, all dwellings. `}
            <Link href={`/${lang}/housing/${homes.city.slug}/`} className="font-semibold text-ink underline underline-offset-2">{bg ? "Историята, сделките и прогнозата за града" : "The city's history, sales and forecast"}</Link>
          </p>
        </section>
      )}

      {towns.list.length > 1 && (
        <section className="pt-14">
          <h2 className="t-h1">{bg ? "Население по общини" : "Population by municipality"}</h2>
          <table className="mt-5 w-full max-w-2xl">
            <thead>
              <tr className="t-small border-b border-line text-ink-muted">
                <th scope="col" className="py-2 text-left font-normal">{bg ? "Община" : "Municipality"}</th>
                <th scope="col" className={th}>{bg ? `края на ${towns.now} г.` : `end of ${towns.now}`}</th>
                <th scope="col" className={th}>{bg ? `от ${towns.then} г.` : `since ${towns.then}`}</th>
              </tr>
            </thead>
            <tbody>
              {towns.list.map((m) => (
                <tr key={m.name} className="border-b border-line">
                  <th scope="row" className="py-2 text-left font-semibold">{m.name}</th>
                  <td className={`${td} font-bold`}>{fmt(m.now, lang)}</td>
                  <td className={`${td} ${toneText(m.change ?? 0)}`}>{m.change === null ? "–" : fmtPct(m.change, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="t-small measure mt-3 text-ink-muted">{bg ? "Сравняваме с 2022 г., защото по-старите числа не са поправени след преброяването. " : "We compare with 2022 because older figures were not corrected after the census. "}{bg ? "Източник: НСИ, отворени данни. Общината включва града и селата около него." : "Source: NSI open data. A municipality is a town with the villages around it."}</p>
        </section>
      )}

      <section className="pt-14">
        <h2 className="t-h1">{bg ? "А при вас?" : "And for you?"}</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            { href: "tools/pay", text: bg ? "Къде съм със заплатата си?" : "Where does my pay put me?" },
            { href: "tools/district", text: bg ? "Сравнете две области" : "Compare two districts" },
          ].map((x) => (
            <li key={x.href}><Link href={`/${lang}/${x.href}/`} className="t-h2 block h-full rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">{x.text}</Link></li>
          ))}
        </ul>
      </section>
      <DistrictLinks lang={lang} not={district} />
    </main>
  );
}
