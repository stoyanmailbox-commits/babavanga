import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { ByYear } from "@/components/ByYear";
import { TrailLd } from "@/components/JsonLd";
import { NextUp } from "@/components/NextUp";
import { PageMap } from "@/components/PageMap";
import { topicBySlug } from "@/lib/topics";
import { TopicHero } from "@/components/TopicHero";
import { isLocale, type Locale } from "@/lib/i18n";
import { topicMeta } from "@/lib/seo";
import { getGroup, getSeries, getModel, getOutlook, getPanel } from "@/lib/data";
import { CITIES, fallVerdict } from "@/lib/cities";
import { housingEpisodes } from "@/lib/panel";
import { RateOutlook } from "@/components/RateOutlook";
import { outOf100 } from "@/lib/outlook";
import { homeAfter } from "@/components/Scenarios";
import { annualMean } from "@/lib/stats";
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import type { SeriesWithForecast } from "@/lib/series";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { CompareChart } from "@/components/charts/CompareChart";
import { MortgageCalculator } from "@/components/MortgageCalculator";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";
import { ModelExplainer } from "@/components/ModelExplainer";
import { CityPrices, type City } from "@/components/CityPrices";
import { DistrictExplorer, type District } from "@/components/DistrictExplorer";
import Link from "next/link";
import type { Metadata } from "next";

const need = (id: string) => {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  return s;
};

export async function generateMetadata({ params }: PageProps<"/[lang]/housing">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? topicMeta("housing", lang) : {};
}

export default async function Housing({ params }: PageProps<"/[lang]/housing">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";

  const hpi = need("hpi-total");
  const hpiNew = need("hpi-new");
  const hpiOld = need("hpi-existing");
  const rate = need("mortgage-rate");
  const volume = need("mortgage-new-volume");
  const stock = need("mortgage-outstanding");
  const cost = need("construction-cost");
  const permits = need("building-permits-index");
  const rent = need("rent-index");
  const wage = need("wage-annual");

  const end = hpi.forecast!.points.at(-1)!;
  const last = hpi.observations.at(-1)!;
  const pct = (v: number) => ((v - last.value) / last.value) * 100;

  const model = getModel("hpi-total"), outlook = getOutlook("hpi-total"), rateOutlook = getOutlook("mortgage-rate");
  const housingPanel = getPanel("housing"), ratesPanel = getPanel("rates");
  const likely = outlook?.scenarios.find((x) => x.id === outlook.likely);
  const falls = outlook?.scenarios.find((x) => x.id === "fall");
  const chance = outlook ? outOf100(outlook.scenarios) : {};
  const cpi = need("hicp-total").observations;
  const inflationNow = (cpi.at(-1)!.value / cpi.at(-13)!.value - 1) * 100;

  const below = Math.round((1 - (hpi.forecast?.probUp ?? 1)) * 100);

  // prices vs wages vs rents vs build costs, as calendar-year averages
  const lines = [
    { id: "hpi", name: bg ? "Цени на жилищата" : "House prices", obs: annualMean(hpi.observations, 4) },
    { id: "wage", name: bg ? "Заплати" : "Wages", obs: wage.observations },
    { id: "rent", name: bg ? "Наеми" : "Rents", obs: annualMean(rent.observations, 12) },
    { id: "cost", name: bg ? "Строителни разходи" : "Building costs", obs: annualMean(cost.observations, 4) },
  ];
  const common = lines.map((l) => new Set(l.obs.map((o) => o.period)));
  const years = [...common[0]].filter((y) => common.every((c) => c.has(y))).sort();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("housing")!.title[lang], path: "housing" }]} />
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <TopicHero t={topicBySlug("housing")!} lang={lang}>
          <p className="measure text-ink-muted">
            {bg
              ? `Индекс на цените на жилищата за цялата страна. Към ${formatPeriod(end.period, lang)} моделите ни очакват ${fmtPct(pct(end.p50), lang, 0)} спрямо днес, вероятно между ${fmtPct(pct(end.p10), lang, 0)} и ${fmtPct(pct(end.p90), lang, 0)}. `
              : `National house price index. By ${formatPeriod(end.period, lang)} our models expect ${fmtPct(pct(end.p50), lang, 0)} from today, likely between ${fmtPct(pct(end.p10), lang, 0)} and ${fmtPct(pct(end.p90), lang, 0)}. `}
            {outlook && likely?.id === "slower" && falls && (bg
              ? `Най-вероятно е цените да растат по-бавно от миналата година (${chance[likely.id]} от 100 сметки). Спад с над 2% излиза в ${chance[falls.id]} от 100. `
              : `Most likely, prices rise more slowly than last year (${chance[likely.id]} of 100 runs). A fall of over 2% comes up in ${chance[falls.id]} of 100. `)}
            <a href="#drivers" className="underline underline-offset-2">
              {bg ? "Как стигаме до това" : "How we get there"}
            </a>
          </p>
        </TopicHero>
        <div className="min-w-0">
          <ForecastChart lang={lang} history={hpi.observations} forecast={hpi.forecast} unit={hpi.unit[lang]} decimals={1} window={28} height={420} labels={chartLabels(lang)} />
          <SourceLine s={hpi} lang={lang} />
        </div>
      </section>

      {hpi.forecast && (
        <section className="space-y-4 pb-4">
          <h2 className="t-h1">{bg ? "Ще паднат ли цените на имотите?" : "Will house prices fall in Bulgaria?"}</h2>
          <p className="measure text-lg">
            <span className="forecast-dots mr-2" aria-hidden><i /><i /><i /></span>
            <b>{fallVerdict(below, lang)}</b>{" "}
            {bg
              ? `В ${below} от 100 от нашите сметки цените през ${periodWords(end.period, lang)} са под сегашните. По средата е промяна от ${fmtPct(pct(end.p50), lang, 0)} спрямо ${periodWords(last.period, lang)} Когато проверихме метода върху миналото, той грешеше средно с ${fmt(hpi.forecast.backtest?.mape ?? 0, lang, 1)}%. Това е сметка върху минали данни, не съвет дали да купувате.`
              : `In ${below} of 100 of our simulations, prices in ${periodWords(end.period, lang)} are below today's. The middle outcome is ${fmtPct(pct(end.p50), lang, 0)} from ${periodWords(last.period, lang)}. Tested on the past, the method was off by ${fmt(hpi.forecast.backtest?.mape ?? 0, lang, 1)}% on average. This is a calculation from past data, not advice on whether to buy.`}
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            {CITIES.map((c) => <Link key={c.slug} href={`/${lang}/housing/${c.slug}/`} className="font-bold underline underline-offset-2">{c.name[lang]}</Link>)}
          </p>
        </section>
      )}

      <Section id="prices" title={bg ? "Цени" : "Prices"} lead={bg ? "Къде поскъпва най-бързо, и как се движат новото строителство и старите жилища." : "Where prices are rising fastest, and how new builds and existing homes compare."}>
        <CityBlock lang={lang} />
        <SeriesPanel s={hpiOld} lang={lang} window={44} intro={<Rise s={hpiOld} lang={lang} />} />
        <SeriesPanel s={hpiNew} lang={lang} window={44} intro={<Rise s={hpiNew} lang={lang} />} />
      </Section>

      <Section id="sales" title={bg ? "Сделки" : "Sales"} lead={salesLead(lang)}>
        <SeriesPanel s={need("sales-count")} lang={lang} window={44} />
        <SeriesPanel s={need("sales-value")} lang={lang} window={44} />
      </Section>

      <Section
        id="affordability"
        title={bg ? "Цени, заплати и наеми" : "Prices, wages and rents"}
        lead={
          bg
            ? "Всички линии започват от 100 в избраната година. Ако цените изпреварват заплатите, жилищата стават по-трудно достъпни."
            : "Every line starts at 100 in the year you pick. When prices outrun wages, homes are getting harder to afford."
        }
      >
        <div className="border-t border-line py-10">
          <CompareChart lang={lang} lines={lines} years={years} defaultBase={years.includes("2015") ? "2015" : years[0]} />
          <p className="t-small mt-3 text-ink-muted">
            {bg ? "Средногодишни стойности. Източници: " : "Annual averages. Sources: "}
            <Credit of={[hpi, rent, cost, wage]} lang={lang} />.
          </p>
        </div>
      </Section>

      <Section id="mortgages" title={bg ? "Ипотеки" : "Mortgages"} lead={bg ? "Колко се теглят, на каква лихва и какво значи това за месечната вноска." : "How much is being borrowed, at what rate, and what that means for a monthly payment."}>
        <div className="border-t border-line py-10">
          <MortgageCalculator lang={lang} rate={rate.observations.at(-1)!.value} ratePeriod={rate.observations.at(-1)!.period} end={rate.forecast?.points.at(-1)} />
        </div>
        <SeriesPanel s={rate} lang={lang} window={96} />
        {rateOutlook && ratesPanel && <RateOutlook lang={lang} outlook={rateOutlook} panel={ratesPanel} rate={rate.observations} />}
        <SeriesPanel s={volume} lang={lang} window={96} intro={bg ? "Обем на новоотпуснатите жилищни кредити за месеца." : "Value of new housing loans granted in the month."} />
        <SeriesPanel s={stock} lang={lang} window={96} intro={bg ? "Общият дълг на домакинствата по жилищни кредити." : "Total household debt on housing loans."} />
      </Section>

      <Section id="construction" title={bg ? "Строителство" : "Construction"} lead={bg ? "Какво се разрешава за строеж и колко струва то." : "What is being permitted, and what building costs."}>
        <SeriesPanel s={permits} lang={lang} window={60} intro={bg ? "Брой жилища в издадените разрешения за строеж, като индекс (2021 = 100). Изпреварва завършените жилища с 1–3 години." : "Dwellings in building permits issued, as an index (2021 = 100). Leads completed homes by 1–3 years."} />
        <PermitsByDistrict lang={lang} />
        <SeriesPanel s={cost} lang={lang} window={60} intro={bg ? "Разходи за материали и труд при ново жилищно строителство." : "Material and labour costs for new residential construction."} />
        <SeriesPanel s={rent} lang={lang} window={120} intro={bg ? "Наемите като част от потребителските цени." : "Rents as part of consumer prices."} />
      </Section>

      {model && outlook && (
        <Section
          id="drivers"
          title={bg ? "Прогнозата с прости думи" : "The forecast in plain words"}
          lead={
            bg
              ? `Представете си жилище, което през ${periodWords(last.period, lang)} струва €${fmt(100000, lang)}. Според прогнозата през ${periodWords(outlook.period, lang)} то ще струва около ${homeAfter(outlook.change.p50, lang)}. В 8 от 10 случая цената ще е между ${homeAfter(outlook.change.p10, lang)} и ${homeAfter(outlook.change.p90, lang)}. Това е средно за страната. Едно отделно жилище може да поскъпне повече или по-малко.`
              : `Picture a home that costs €${fmt(100000, lang)} in ${periodWords(last.period, lang)}. By ${periodWords(outlook.period, lang)} the forecast puts it at about ${homeAfter(outlook.change.p50, lang)}. In 8 cases out of 10 the price will be between ${homeAfter(outlook.change.p10, lang)} and ${homeAfter(outlook.change.p90, lang)}. This is the national average. Any one home may rise by more or less.`
          }
        >
          <ModelExplainer lang={lang} model={model} outlook={outlook} latest={last.value} episodes={housingPanel && housingEpisodes(housingPanel, 8, 10)} inflationNow={inflationNow} />
          <p className="t-small pb-10 text-ink-muted">
            <Link href={`/${lang}/methodology/`} className="underline underline-offset-2">
              {bg ? "Как работят моделите и колко са точни" : "How the models work and how accurate they are"}
            </Link>
          </p>
        </Section>
      )}
      <ByYear lang={lang} slug="housing" />
      <NextUp lang={lang} slug="housing" />
      <PageMap lang={lang} />
    </main>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 pt-10">
      <h2 className="t-h1">{title}</h2>
      <p className="measure mt-3 pb-4 text-lg text-ink-muted">{lead}</p>
      {children}
    </section>
  );
}

function Rise({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const o = s.observations;
  const base = o.find((x) => x.period === "2015-Q1") ?? o[0];
  const last = o.at(-1)!;
  const times = last.value / base.value;
  return (
    <>
      {lang === "bg"
        ? `От ${formatPeriod(base.period, lang)} до ${formatPeriod(last.period, lang)} цените са се умножили по ${fmt(times, lang, 1)}.`
        : `From ${formatPeriod(base.period, lang)} to ${formatPeriod(last.period, lang)} prices multiplied by ${fmt(times, lang, 1)}.`}
    </>
  );
}


/** NSI open data: dwellings in building permits, per district and year, and per 1,000 residents. */
function PermitsByDistrict({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const national = getSeries("nsi-permits-dwellings");
  const series = getGroup("nsi-permits-district");
  if (!national || !series.length) return null;
  // whole years only: sum the four quarters
  const yearly = (obs: { period: string; value: number }[]) => {
    const acc = new Map<string, { sum: number; n: number }>();
    for (const o of obs) {
      const y = o.period.slice(0, 4);
      const a = acc.get(y) ?? { sum: 0, n: 0 };
      acc.set(y, { sum: a.sum + o.value, n: a.n + 1 });
    }
    return Object.fromEntries([...acc].filter(([, a]) => a.n === 4).map(([y, a]) => [y, a.sum]));
  };
  const districts: District[] = series.map((s) => ({
    code: s.dims!.nuts3,
    name: s.title[lang].replace(/^[^:]+: /, ""),
    values: yearly(s.observations),
  }));
  const years = [...new Set(districts.flatMap((d) => Object.keys(d.values)))].sort();
  const latest = years.at(-1)!;
  const perThousand = Object.fromEntries(
    districts.flatMap((d) => {
      const pop = getSeries(`pop-district-${d.code.toLowerCase()}`)?.observations;
      const p = pop?.find((o) => o.period === latest) ?? pop?.filter((o) => o.period <= latest).at(-1);
      return p && d.values[latest] !== undefined ? [[d.code, (d.values[latest] / p.value) * 1000]] : [];
    }),
  );
  const last = national.observations.at(-1)!;
  return (
    <article className="space-y-6 border-t border-line py-10">
      <h3 className="t-h2">{bg ? "Къде се строи" : "Where homes are being built"}</h3>
      <p className="measure text-ink-muted">
        {bg
          ? `Жилища в издадените разрешения за строеж на нови жилищни сгради, по области и години. „На 1000 души“ показва къде се строи най-интензивно спрямо населението. Последни данни от НСИ: ${formatPeriod(last.period, lang)}.`
          : `Dwellings in permits for new residential buildings, by district and year. "Per 1,000 people" shows where building is most intense relative to population. Latest NSI data: ${formatPeriod(last.period, lang)}.`}
      </p>
      <DistrictExplorer
        lang={lang}
        districts={districts}
        years={years}
        defaultBase={years.includes("2019") ? "2019" : years[0]}
        summary={{
          bg: "От {base} до {latest} жилищата в новите разрешения в страната са се променили с {pct}. Намаляват в {n} от {m} области.",
          en: "From {base} to {latest} dwellings in new permits across the country changed by {pct}. They fell in {n} of {m} districts.",
        }}
        share={{ label: bg ? "На 1000 души" : "Per 1,000 people", values: perThousand, suffix: "", decimals: 1 }}
      />
      <p className="t-small measure text-ink-muted">
        {bg ? "Източник: НСИ, отворени данни (набор 654)." : "Source: NSI open data (dataset 654)."} {national.notes?.[lang]}
      </p>
    </article>
  );
}

/** NSI Infostat: price index and sales in the six largest cities, next to the country as a whole. */
function CityBlock({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const prices = getGroup("hpi-city");
  if (!prices.length) return null;
  const types = ["total", "new", "existing"] as const;
  const national = { total: "hpi-total", new: "hpi-new", existing: "hpi-existing" };
  const ids = ["sofia", "plovdiv", "varna", "burgas", "ruse", "stara-zagora"];
  const pack = (price: string, sales: string) => {
    const p = need(price);
    return { obs: p.observations, forecast: p.forecast, unit: p.unit[lang], sales: getSeries(sales)?.observations.at(-1) ?? null };
  };
  const city = (id: string, name: string, price: (t: (typeof types)[number]) => string): City => ({
    id,
    name,
    total: pack(price("total"), `sales-city-${id}-total`),
    new: pack(price("new"), `sales-city-${id}-new`),
    existing: pack(price("existing"), `sales-city-${id}-existing`),
  });
  const cities = [
    ...ids.map((id) => city(id, need(`hpi-city-${id}-total`).title[lang].replace(/^[^,]+, ([^:]+):.*$/, "$1"), (t) => `hpi-city-${id}-${t}`)),
    city("country", bg ? "Цялата страна" : "Whole country", (t) => national[t]),
  ];
  // consumer prices by quarter, to take inflation out
  const cpi = new Map<string, number[]>();
  for (const o of need("hicp-total").observations) {
    const k = `${o.period.slice(0, 4)}-Q${Math.ceil(Number(o.period.slice(5)) / 3)}`;
    cpi.set(k, [...(cpi.get(k) ?? []), o.value]);
  }
  const cpiQ = Object.fromEntries([...cpi].filter(([, v]) => v.length === 3).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / 3]));
  return (
    <article className="space-y-6 border-t border-line py-10">
      <h3 className="t-h2">{bg ? "Шестте най-големи града" : "The six largest cities"}</h3>
      <p className="measure text-ink-muted">
        {bg
          ? "НСИ измерва цените отделно в градовете с над 120 000 жители. Изберете град, за да видите историята и прогнозата му."
          : "NSI measures prices separately in cities of more than 120,000 people. Pick a city to see its history and forecast."}
      </p>
      <CityPrices lang={lang} cities={cities} cpi={cpiQ} labels={chartLabels(lang)} />
      <p className="t-small measure text-ink-muted">
        {bg ? "Източници: НСИ, Инфостат " : "Sources: NSI Infostat "}
        <a className="underline underline-offset-2" href="https://www.nsi.bg/en/infostat/1423" target="_blank" rel="noreferrer">1423</a>,{" "}
        <a className="underline underline-offset-2" href="https://www.nsi.bg/en/infostat/1943" target="_blank" rel="noreferrer">1943</a>,{" "}
        <a className="underline underline-offset-2" href="https://www.nsi.bg/en/infostat/1939" target="_blank" rel="noreferrer">1939</a>
        {bg ? "; за страната: " : "; country: "}
        <Credit of={["hpi-total"]} lang={lang} />
        {bg ? "; инфлация: " : "; inflation: "}
        <Credit of={["hicp-total"]} lang={lang} />.{" "}
        {bg
          ? "Прогнозите за градовете съчетават собствената им тенденция с това, което е следвало при подобен ръст и подобни продажби в Европа. Прогнозата за страната отчита и лихви, кредити и доходи."
          : "City forecasts combine each city's own trend with what followed similar growth and similar sales across Europe. The country forecast also weighs rates, lending and incomes."}
      </p>
    </article>
  );
}

/** One sentence on where sales are heading, set against prices. */
function salesLead(lang: Locale) {
  const bg = lang === "bg";
  const change = (id: string) => {
    const o = need(id).observations;
    return { period: o.at(-1)!.period, pct: (o.at(-1)!.value / o.at(-5)!.value - 1) * 100 };
  };
  const n = change("sales-count"), p = change("hpi-total");
  const when = formatPeriod(n.period, lang);
  const by = (v: number, d: number) => `${fmt(Math.abs(v), lang, d)}%`;
  const sales = bg
    ? `През ${when} сделките с жилища са с ${by(n.pct, 0)} ${n.pct < 0 ? "по-малко" : "повече"} от година по-рано`
    : `In ${when} there were ${by(n.pct, 0)} ${n.pct < 0 ? "fewer" : "more"} home sales than a year earlier`;
  if (n.period !== p.period) return `${sales}.`;
  const against = Math.sign(n.pct) !== Math.sign(p.pct);
  const prices = bg ? `цените са с ${by(p.pct, 1)} ${p.pct < 0 ? "по-ниски" : "по-високи"}` : `prices were ${by(p.pct, 1)} ${p.pct < 0 ? "lower" : "higher"}`;
  return `${sales}${bg ? (against ? ", а " : " и ") : against ? ", yet " : ", and "}${prices}.`;
}
