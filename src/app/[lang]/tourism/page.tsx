import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { ForecastDrivers } from "@/components/ForecastDrivers";
import { ByYear } from "@/components/ByYear";
import { TrailLd } from "@/components/JsonLd";
import { NextUp } from "@/components/NextUp";
import { PageMap } from "@/components/PageMap";
import { topicBySlug } from "@/lib/topics";
import { TopicHero } from "@/components/TopicHero";
import { isLocale } from "@/lib/i18n";
import { topicMeta } from "@/lib/seo";
import { getGroup, getSeasonOutlook, getSeries } from "@/lib/data";
import { fmtMillions } from "@/lib/format";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { SeasonChart } from "@/components/charts/SeasonChart";
import { YearOverlayChart } from "@/components/charts/YearOverlayChart";
import { DistrictExplorer, type District } from "@/components/DistrictExplorer";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";

export async function generateMetadata({ params }: PageProps<"/[lang]/tourism">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? topicMeta("tourism", lang) : {};
}

/** "млн." at a sentence end must not get a second full stop */
const dots = (t: string) => t.replaceAll("..", ".");
const pct = (p: number) => `${Math.round(p * 100)}%`;

export default async function Tourism({ params }: PageProps<"/[lang]/tourism">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";

  const nights = getSeries("tour-nights");
  const out = getSeasonOutlook("tour-nights");
  if (!nights?.forecast || !out) throw new Error("missing tourism data: run npm run ingest");
  const outFor = getSeasonOutlook("tour-nights-foreign");
  const L = chartLabels(lang);

  const lastYear = Number(nights.observations.at(-1)!.period.slice(0, 4));
  const overlayYears = [2019, lastYear - 3, lastYear - 2, lastYear - 1, lastYear].filter((y, i, a) => a.indexOf(y) === i);

  const forByCode = new Map(getGroup("tour-district-for").map((s) => [s.dims!.nuts3, s]));
  const districts: District[] = getGroup("tour-district").map((s) => ({
    code: s.dims!.nuts3,
    name: s.title[lang].replace(/^(Нощувки|Nights): /, ""),
    values: Object.fromEntries(s.observations.map((o) => [o.period, o.value])),
  }));
  const years = [...new Set(districts.flatMap((x) => Object.keys(x.values)))].sort();
  const latest = years.at(-1)!;
  const share = Object.fromEntries(
    districts.flatMap((d) => {
      const f = forByCode.get(d.code)?.observations.find((o) => o.period === latest)?.value;
      const t = d.values[latest];
      return f !== undefined && t ? [[d.code, (f / t) * 100]] : [];
    }),
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("tourism")!.title[lang], path: "tourism" }]} />
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <TopicHero t={topicBySlug("tourism")!} lang={lang}>
          <p className="measure">
            {dots(
              bg
                ? `Лятото на ${out.lastYear} г. донесе ${fmtMillions(out.last, lang, 1)} нощувки от юни до септември. ${out.last >= out.record ? "Това е рекорд." : `Рекордът е ${fmtMillions(out.record, lang, 1)} от ${out.recordYear} г.`}`
                : `Summer ${out.lastYear} brought ${fmtMillions(out.last, lang, 1)} nights from June to September. ${out.last >= out.record ? "That is a record." : `The record is ${fmtMillions(out.record, lang, 1)} from ${out.recordYear}.`}`,
            )}
          </p>
          <p className="t-small measure flex items-baseline gap-2 text-ink-muted">
            <span className="forecast-dots shrink-0" aria-hidden><i /><i /><i /></span>
            <span>
              {dots(
                bg
                  ? `Прогноза за лято ${out.year}: около ${fmtMillions(out.p50, lang, 1)}, вероятно между ${fmtMillions(out.p10, lang, 1)} и ${fmtMillions(out.p90, lang, 1)}. Шанс за рекорд: ${pct(out.probRecord)}.`
                  : `Forecast for summer ${out.year}: about ${fmtMillions(out.p50, lang, 1)}, likely between ${fmtMillions(out.p10, lang, 1)} and ${fmtMillions(out.p90, lang, 1)}. Chance of a record: ${pct(out.probRecord)}.`,
              )}
            </span>
          </p>
        </TopicHero>
        <div className="min-w-0">
          <SeasonChart
            lang={lang}
            history={out.history}
            outlook={out}
            labels={{
              measured: bg ? "Нощувки юни–септ., млн." : "Nights June–Sept, million",
              forecast: L.forecast,
              range: L.range80,
              record: bg ? "рекорд" : "record",
            }}
          />
          <p className="t-small mt-2 text-ink-muted">
            {bg
              ? "Нощувки в хотели и подобни места за настаняване през юни–септември, в милиони. 2020–2021 (светлите стълбове): COVID-19. "
              : "Nights in hotels and similar accommodation, June–September, in millions. 2020–2021 (pale bars): COVID-19. "}
          </p>
          <SourceLine s={nights} lang={lang} />
        </div>
      </section>

      <section id="months" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Годината по месеци" : "The year, month by month"}</h2>
        <p className="measure mt-3 text-lg text-ink-muted">
          {bg
            ? "Всяка линия е една година. Лятото носи над половината нощувки, но зимата и есента растат. Натиснете година в легендата, за да я скриете."
            : "Each line is one year. Summer brings over half of all nights, but winter and autumn are growing. Tap a year in the legend to hide it."}
        </p>
        <div className="border-t border-line py-10">
          <YearOverlayChart lang={lang} obs={nights.observations} forecast={nights.forecast.points} years={overlayYears} labels={{ forecast: L.forecast }} />
          <p className="t-small mt-3 text-ink-muted">{bg ? "Нощувки в хотели, милиони на месец." : "Hotel nights, millions per month."}</p>
        </div>
        <div className="border-t border-line py-10">
          <h3 className="t-h2">{bg ? "Цялата история" : "The whole history"}</h3>
          <div className="mt-6">
            <ForecastChart lang={lang} history={nights.observations} forecast={nights.forecast} unit={nights.unit[lang]} decimals={0} window={120} labels={L} />
          </div>
          <p className="t-small mt-3 measure text-ink-muted">
            {bg
              ? "Прогнозата не приема пандемията за обичаен риск: при изчислението март 2020 – декември 2021 г. е заменен с плавен преход между 2019 и 2022 г. На графиката данните са такива, каквито са публикувани."
              : "The forecast does not treat the pandemic as an ordinary risk: for the calculation, March 2020 to December 2021 is replaced by a smooth bridge from 2019 to 2022. The chart shows the data as published."}
          </p>
        </div>
      </section>

      <section id="visitors" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Чужденци и българи" : "Foreign and local guests"}</h2>
        {outFor && (
          <p className="measure mt-3 text-lg text-ink-muted">
            {dots(
              bg
                ? `Летният рекорд на чужденците е от ${outFor.recordYear} г.: ${fmtMillions(outFor.record, lang, 1)} нощувки. През ${outFor.lastYear} г. бяха ${fmtMillions(outFor.last, lang, 1)}. Шансът ${outFor.year} г. да го подобри е ${pct(outFor.probRecord)}.`
                : `Foreign visitors' summer record dates from ${outFor.recordYear}: ${fmtMillions(outFor.record, lang, 1)} nights. In ${outFor.lastYear} they spent ${fmtMillions(outFor.last, lang, 1)}. The chance that ${outFor.year} beats it is ${pct(outFor.probRecord)}.`,
            )}
          </p>
        )}
        {["tour-nights-foreign", "tour-nights-domestic"].map((id) => {
          const s = getSeries(id);
          return s ? <SeriesPanel key={id} s={s} lang={lang} /> : null;
        })}
      </section>

      <section id="districts" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Къде се нощува" : "Where people stay"}</h2>
        <p className="measure mt-3 pb-4 text-lg text-ink-muted">
          {bg
            ? `Нощувки по области за цялата година, във всички места за настаняване. Данните по области започват от ${years[0]} г.`
            : `Nights per district over the whole year, in all accommodation. District data start in ${years[0]}.`}
        </p>
        <div className="border-t border-line py-10">
          <DistrictExplorer
            lang={lang}
            districts={districts}
            years={years}
            defaultBase={years.at(-2)!}
            summary={{
              bg: "От {base} до {latest} нощувките в страната са се променили с {pct}. Намаляват в {n} от {m} области.",
              en: "From {base} to {latest} nights across the country changed by {pct}. They fell in {n} of {m} districts.",
            }}
            share={{ label: bg ? "Дял чужденци" : "Foreign share", values: share }}
          />
          <p className="t-small mt-3 text-ink-muted">
            {bg
              ? `Брой нощувки за годината; „Дял чужденци“ е за ${latest} г. Източник: `
              : `Nights over the year; "foreign share" is for ${latest}. Source: `}
            <Credit of={[...getGroup("tour-district"), ...getGroup("tour-district-for")]} lang={lang} />.
          </p>
        </div>
      </section>

      <section id="money" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Легла, заетост и пари" : "Beds, occupancy and money"}</h2>
        <p className="measure mt-3 pb-4 text-lg text-ink-muted">
          {bg ? "Колко места има, колко от тях се пълнят и колко харчат гостите." : "How many places there are, how full they get, and what guests spend."}
        </p>
        {["tour-occupancy", "tour-arrivals", "tour-beds", "tour-receipts", "tour-spending"].map((id) => {
          const s = getSeries(id);
          return s ? <SeriesPanel key={id} s={s} lang={lang} /> : null;
        })}
      </section>
      <ForecastDrivers lang={lang} slug="tourism" ids={["tour-nights", "tour-nights-foreign", "tour-nights-domestic", "tour-occupancy", "tour-arrivals", "tour-beds", "tour-receipts", "tour-spending"]} />
      <ByYear lang={lang} slug="tourism" />
      <NextUp lang={lang} slug="tourism" />
      <PageMap lang={lang} />
    </main>
  );
}
