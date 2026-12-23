import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { Credit } from "@/components/Credit";
import { TrailLd } from "@/components/JsonLd";
import { chartLabels } from "@/components/SeriesPanel";
import { toneText } from "@/components/tone";
import { CITIES, cityAgainstPay, fallVerdict, cityBySlug, cityChange, cityHpi, cityRanking, cityYears } from "@/lib/cities";
import { getSeries } from "@/lib/data";
import { DISTRICT_PAGES } from "@/lib/districts";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import { isLocale, locales } from "@/lib/i18n";
import { citySeo, pageMeta } from "@/lib/seo";
import { topicBySlug } from "@/lib/topics";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => CITIES.map((c) => ({ lang, city: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/housing/[city]">): Promise<Metadata> {
  const { lang, city } = await params;
  return isLocale(lang) && cityBySlug(city) ? pageMeta(lang, `housing/${city}`, citySeo(city, lang)) : {};
}

export default async function CityPage({ params }: PageProps<"/[lang]/housing/[city]">) {
  const { lang, city } = await params;
  const c = cityBySlug(city);
  if (!isLocale(lang) || !c) notFound();
  const bg = lang === "bg", s = cityHpi(city), last = s.observations.at(-1)!, f = s.forecast, end = f?.points.at(-1);
  const year = cityChange(city, 1)!, country = getSeries("hpi-total")!.observations, there = country.find((o) => o.period === last.period), before = country.find((o) => o.period === `${Number(last.period.slice(0, 4)) - 1}${last.period.slice(4)}`);
  const national = there && before ? (there.value / before.value - 1) * 100 : null;
  const sale = getSeries(`sales-city-${city}-total`)?.observations.at(-1), years = cityYears(city), ranking = cityRanking(lang);
  const falls = f ? Math.round((1 - f.probUp) * 100) : 0, from = (v: number) => (v / last.value - 1) * 100, pct = (v: number) => fmtPct(v, lang, 0);
  const verdict = fallVerdict(falls, lang), against = [5, 10].flatMap((n) => cityAgainstPay(city, n) ?? []);
  const cell = (v: number | null) => <td className={`py-2 pl-3 text-right tabular-nums ${v === null ? "text-ink-muted" : toneText(v)}`}>{v === null ? "–" : fmtPct(v, lang)}</td>;
  const th = "py-2 pl-3 text-right font-normal";
  const district = DISTRICT_PAGES.find((d) => d.code === c.district)!;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("housing")!.title[lang], path: "housing" }, { name: c.name[lang], path: `housing/${city}` }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/housing/`} className="text-ink-muted underline underline-offset-2">{topicBySlug("housing")!.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{bg ? `Цени на имотите ${c.in.bg}` : `House prices ${c.in.en}`}</h1>
        </div>
        <div className="space-y-1">
          <p className={`t-display ${toneText(year)}`}>{fmtPct(year, lang)}</p>
          <p className="text-lg">{bg ? "за една година" : "in a year"} <span className="text-ink-muted">({periodWords(last.period, lang)})</span></p>
        </div>
        <p className="measure text-lg">
          {national !== null && (bg ? `В цялата страна промяната е ${fmtPct(national, lang)}. ` : `Across the country the change is ${fmtPct(national, lang)}. `)}
          {[5, 10].map((n) => { const v = cityChange(city, n); return v === null ? null : bg ? `За ${n} години: ${pct(v)}. ` : `Over ${n} years: ${pct(v)}. `; })}
          {sale && (bg ? `Сделките са с ${fmt(Math.abs(sale.value), lang, 1)}% ${sale.value < 0 ? "по-малко" : "повече"} от година по-рано (${periodWords(sale.period, lang)}).` : `There were ${fmt(Math.abs(sale.value), lang, 1)}% ${sale.value < 0 ? "fewer" : "more"} sales than a year earlier (${periodWords(sale.period, lang)}).`)}
        </p>
      </header>

      {f && end && (
        <section className="space-y-4">
          <h2 className="t-h1">{bg ? `Ще паднат ли цените ${c.in.bg}?` : `Will prices fall ${c.in.en}?`}</h2>
          <p className="measure text-lg">
            <span className="forecast-dots mr-2" aria-hidden><i /><i /><i /></span>
            <b>{verdict}</b>{" "}
            {bg
              ? `В ${falls} от 100 от нашите сметки цените през ${periodWords(end.period, lang)} са под сегашните. По средата е промяна от ${pct(from(end.p50))}, а в 8 от 10 случая тя е между ${pct(from(end.p10))} и ${pct(from(end.p90))}.`
              : `In ${falls} of 100 of our simulations, prices in ${periodWords(end.period, lang)} are below today's. The middle outcome is ${pct(from(end.p50))}, and 8 in 10 fall between ${pct(from(end.p10))} and ${pct(from(end.p90))}.`}
          </p>
          <ForecastChart lang={lang} history={s.observations} forecast={f} unit={s.unit[lang]} decimals={1} height={360} labels={chartLabels(lang)} />
          <p className="t-small measure text-ink-muted">
            {f.backtest && (bg ? `Когато проверихме метода върху миналото, той грешеше средно с ${fmt(f.backtest.mape, lang, 1)}%. ` : `Tested on the past, the method was off by ${fmt(f.backtest.mape, lang, 1)}% on average. `)}
            {bg ? "Прогнозата е сметка върху минали данни, не съвет дали да купувате. " : "The forecast is a calculation from past data, not advice on whether to buy. "}
            <Link href={`/${lang}/methodology/`} className="underline underline-offset-2">{bg ? "Как се прави" : "How it is made"}</Link>
          </p>
        </section>
      )}

      {against.length > 0 && (
        <section className="pt-14">
          <h2 className="t-h1">{bg ? "Цените или заплатите растат по-бързо?" : "Are prices rising faster than pay?"}</h2>
          <p className="measure mt-3 text-lg">
            {against.map((x) => {
              const real = ((1 + x.price / 100) / (1 + x.pay / 100) - 1) * 100, even = Math.abs(real) < 1;
              return bg
                ? `За ${x.years} години жилищата ${c.in.bg} са ${x.price < 0 ? "поевтинели" : "поскъпнали"} с ${fmt(Math.abs(x.price), lang)}%, а средната заплата в областта е ${x.pay < 0 ? "намаляла" : "нараснала"} с ${fmt(Math.abs(x.pay), lang)}%. ${even ? "Спрямо заплатите цената е почти същата. " : `Спрямо заплатите жилищата са с ${fmt(Math.abs(real), lang)}% ${real > 0 ? "по-скъпи" : "по-евтини"}. `}`
                : `Over ${x.years} years homes ${c.in.en} became ${fmt(Math.abs(x.price), lang)}% ${x.price < 0 ? "cheaper" : "dearer"}, while average pay in the district ${x.pay < 0 ? "fell" : "grew"} by ${fmt(Math.abs(x.pay), lang)}%. ${even ? "Against pay, the price is almost the same. " : `Against pay, homes are ${fmt(Math.abs(real), lang)}% ${real > 0 ? "dearer" : "cheaper"}. `}`;
            })}
          </p>
        </section>
      )}

      <section className="pt-14">
        <h2 className="t-h1">{bg ? "Промяна по години" : "Change by year"}</h2>
        <table className="mt-5 w-full max-w-2xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              <th scope="col" className="py-2 text-left font-normal">{bg ? "Година" : "Year"}</th>
              <th scope="col" className={th}>{bg ? "Всички" : "All"}</th>
              <th scope="col" className={th}>{bg ? "Нови" : "New"}</th>
              <th scope="col" className={th}>{bg ? "Стари" : "Existing"}</th>
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year} className="border-b border-line">
                <th scope="row" className="py-2 text-left font-semibold">{y.year}{y.to ? "*" : ""}</th>
                {cell(y.total)}{cell(y.new)}{cell(y.existing)}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="t-small measure mt-3 text-ink-muted">
          {bg ? "Средно за годината спрямо предишната. " : "Yearly average against the year before. "}
          {years[0]?.to && (bg ? `* До ${periodWords(years[0].to, lang)}, спрямо същите месеци на предишната. ` : `* To ${periodWords(years[0].to, lang)}, against the same months of the year before. `)}
          {bg ? "Официалната статистика мери как се променят цените, а не колко струва квадратният метър, затова тук няма цени на кв. м. " : "Official statistics measure how prices change, not what a square metre costs, so there are no prices per m² here. "}
          {bg ? "Източник: " : "Source: "}<Credit of={[s.id, `sales-city-${city}-total`]} lang={lang} />
        </p>
      </section>

      <section className="pt-14">
        <h2 className="t-h1">{bg ? "Сред шестте най-големи града" : "Among the six largest cities"}</h2>
        <table className="mt-5 w-full max-w-2xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              <th scope="col" className="py-2 text-left font-normal">{bg ? "Град" : "City"}</th>
              <th scope="col" className={th}>{bg ? "за 1 година" : "1 year"}</th>
              <th scope="col" className={th}>{bg ? "за 5 години" : "5 years"}</th>
              <th scope="col" className={th}>{bg ? "за 10 години" : "10 years"}</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r) => (
              <tr key={r.slug} className={`border-b border-line ${r.slug === city ? "bg-surface-2" : ""}`}>
                <th scope="row" className="py-2 text-left font-semibold">{r.slug === city ? r.name : <Link href={`/${lang}/housing/${r.slug}/`} className="underline decoration-line underline-offset-2 hover:decoration-ink">{r.name}</Link>}</th>
                {cell(r.year)}{cell(r.five)}{cell(r.ten)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="pt-14">
        <h2 className="t-h1">{bg ? "А при вас?" : "And for you?"}</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            { href: "tools/home", text: bg ? "Какво жилище мога да си позволя?" : "What home can I afford?" },
            { href: `regions/${district.slug}`, text: bg ? `Заплати, доходи и население ${c.in.bg} и областта` : `Pay, incomes and population ${c.in.en} and its district` },
          ].map((x) => (
            <li key={x.href}><Link href={`/${lang}/${x.href}/`} className="t-h2 block h-full rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">{x.text}</Link></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
