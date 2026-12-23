import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { ForecastDrivers } from "@/components/ForecastDrivers";
import { ByYear } from "@/components/ByYear";
import { DistrictLinks } from "@/components/DistrictLinks";
import { TrailLd } from "@/components/JsonLd";
import { NextUp } from "@/components/NextUp";
import { PageMap } from "@/components/PageMap";
import { topicBySlug } from "@/lib/topics";
import { TopicHero } from "@/components/TopicHero";
import { isLocale } from "@/lib/i18n";
import { topicMeta } from "@/lib/seo";
import { getGroup, getSeries, getTable } from "@/lib/data";
import { fmt, fmtMillions } from "@/lib/format";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { ChangeChart } from "@/components/charts/ChangeChart";
import { DistrictExplorer, type District } from "@/components/DistrictExplorer";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";

export async function generateMetadata({ params }: PageProps<"/[lang]/population">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? topicMeta("population", lang) : {};
}

/** "млн." at a sentence end must not get a second full stop */
const dots = (t: string) => t.replaceAll("..", ".");

const need = (id: string) => {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  return s;
};

export default async function Population({ params }: PageProps<"/[lang]/population">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";

  const pop = need("pop-total");
  const proj = getSeries("pop-projection");
  const births = need("pop-births"), deaths = need("pop-deaths"), migration = need("pop-migration");
  const f = pop.forecast!;
  const end = f.points.at(-1)!;
  const last = pop.observations.at(-1)!;
  const projEnd = proj?.observations.find((o) => o.period === end.period);
  const peak = pop.observations.reduce((a, b) => (b.value > a.value ? b : a));
  const yr = last.period;
  const b = births.observations.find((o) => o.period === yr) ?? births.observations.at(-1)!;
  const d = deaths.observations.find((o) => o.period === b.period)!;
  const m = migration.observations.find((o) => o.period === b.period);

  const districts: District[] = getGroup("pop-district").map((s) => ({
    code: s.dims!.nuts3,
    name: s.title[lang].replace(/^(Население|Population): /, ""),
    values: Object.fromEntries(s.observations.map((o) => [o.period, o.value])),
  }));
  const years = [...new Set(districts.flatMap((x) => Object.keys(x.values)))].sort();

  // NSI open data by municipality: shown only when it is about as recent as the district data
  // (an old archived copy would sit oddly next to this year's figures)
  const muni = getTable("pop-municipality");
  const muniLatest = muni?.periods.at(-1);
  const municipalities =
    muni && muniLatest && Number(muniLatest) >= Number(years.at(-1)) - 2
      ? {
          years: muni.periods,
          notes: muni.notes?.[lang],
          rows: muni.rows.map((r) => ({
            code: r.code,
            name: r.parent ? `${r.name[lang]}${r.name[lang] === districtName(r.parent, lang) ? "" : ` (${districtName(r.parent, lang)})`}` : r.name[lang],
            values: r.values,
          })),
        }
      : null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("population")!.title[lang], path: "population" }]} />
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <TopicHero t={topicBySlug("population")!} lang={lang}>
          <p className="measure text-ink-muted">
            {dots(bg
              ? `Към 1 януари ${last.period} г. сме ${fmt(last.value, lang)}. Най-много сме били през ${peak.period} г.: ${fmtMillions(peak.value, lang)}. `
              : `On 1 January ${last.period} there were ${fmt(last.value, lang)} of us. The peak was in ${peak.period}: ${fmtMillions(peak.value, lang)}. `)}
          </p>
          <p className="t-small measure flex items-baseline gap-2 text-ink-muted">
            <span className="forecast-dots shrink-0" aria-hidden><i /><i /><i /></span>
            <span>
              {dots(bg
                ? `Ако тенденцията продължи, през ${end.period} г. ще сме около ${fmtMillions(end.p50, lang)}, вероятно между ${fmtMillions(end.p10, lang)} и ${fmtMillions(end.p90, lang)}.`
                : `If the trend continues, there will be about ${fmtMillions(end.p50, lang)} of us in ${end.period}, likely between ${fmtMillions(end.p10, lang)} and ${fmtMillions(end.p90, lang)}.`)}
              {projEnd && dots(bg ? ` Официалната прогноза на Евростат е ${fmtMillions(projEnd.value, lang)}.` : ` Eurostat's official projection is ${fmtMillions(projEnd.value, lang)}.`)}
            </span>
          </p>
        </TopicHero>
        <div className="min-w-0">
          <ForecastChart
            lang={lang}
            history={pop.observations}
            forecast={f}
            unit={pop.unit[lang]}
            decimals={0}
            height={420}
            labels={chartLabels(lang)}
            reference={proj ? { name: bg ? "Евростат, официална прогноза" : "Eurostat official projection", obs: proj.observations, until: "2050" } : undefined}
          />
          <SourceLine s={pop} lang={lang} />
        </div>
      </section>

      <section id="change" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Защо намаляваме" : "Why the numbers fall"}</h2>
        <p className="measure mt-3 text-lg text-ink-muted">
          {bg
            ? `През ${b.period} г. са родени ${fmt(b.value, lang)} деца, а са починали ${fmt(d.value, lang)} души. Само от това населението намалява с ${fmt(d.value - b.value, lang)} души за година.${m ? ` Нетната миграция е ${m.value >= 0 ? "+" : "−"}${fmt(Math.abs(m.value), lang)}${m.value > 0 ? " и смекчава спада." : "."}` : ""}`
            : `In ${b.period}, ${fmt(b.value, lang)} children were born and ${fmt(d.value, lang)} people died. That alone shrinks the population by ${fmt(d.value - b.value, lang)} a year.${m ? ` Net migration was ${m.value >= 0 ? "+" : "−"}${fmt(Math.abs(m.value), lang)}${m.value > 0 ? ", softening the fall." : "."}` : ""}`}
        </p>
        <div className="border-t border-line py-10">
          <ChangeChart
            lang={lang}
            births={births.observations}
            deaths={deaths.observations}
            migration={migration.observations}
            labels={{ births: bg ? "Родени" : "Births", deaths: bg ? "Починали" : "Deaths", migration: bg ? "Нетна миграция" : "Net migration", total: bg ? "Обща промяна" : "Total change" }}
          />
          <p className="t-small mt-3 text-ink-muted">
            {bg
              ? "Хора за година. Скокът в миграцията около 2021 г. включва корекции след преброяването. Източник: "
              : "People per year. The migration jump around 2021 includes post-census adjustments. Source: "}
            <Credit of={[births, deaths, migration]} lang={lang} />.
          </p>
        </div>
        <SeriesPanel s={births} lang={lang} />
        <SeriesPanel s={deaths} lang={lang} />
      </section>

      <section id="districts" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Областите" : "The districts"}</h2>
        <p className="measure mt-3 pb-4 text-lg text-ink-muted">
          {bg ? "Кои области растат и кои се топят. Изберете година за сравнение." : "Which districts grow and which shrink. Pick a year to compare from."}
        </p>
        <div className="border-t border-line py-10">
          <DistrictExplorer lang={lang} districts={districts} years={years} defaultBase={years.includes("2011") ? "2011" : years[0]} />
          <p className="t-small mt-3 text-ink-muted">{bg ? "Население към 1 януари. Източник: " : "Population on 1 January. Source: "}<Credit of={getGroup("pop-district")} lang={lang} />.</p>
        </div>
      </section>

      {municipalities && (
        <section id="municipalities" className="scroll-mt-6 pt-10">
          <h2 className="t-h1">{bg ? "Общините" : "The municipalities"}</h2>
          <p className="measure mt-3 pb-4 text-lg text-ink-muted">
            {bg ? "Всички общини в България. Потърсете своята или вижте кои се топят най-бързо." : "Every municipality in Bulgaria. Find yours, or see which are shrinking fastest."}
          </p>
          <div className="border-t border-line py-10">
            <DistrictExplorer
              lang={lang}
              districts={municipalities.rows}
              years={municipalities.years}
              defaultBase={municipalities.years.includes("2011") ? "2011" : municipalities.years[0]}
              summary={{
                bg: "От {base} до {latest} населението в общините се е променило с {pct}. Намалява в {n} от {m} общини.",
                en: "From {base} to {latest} the population of the municipalities changed by {pct}. It shrank in {n} of {m}.",
              }}
              searchable
              initialLimit={20}
            />
            <p className="t-small mt-3 text-ink-muted">
              {bg ? "Източник: НСИ, отворени данни (набор 1169)." : "Source: NSI open data (dataset 1169)."} {municipalities.notes}
            </p>
          </div>
        </section>
      )}

      <section id="ageing" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Застаряване и здраве" : "Ageing and health"}</h2>
        <p className="measure mt-3 pb-4 text-lg text-ink-muted">
          {bg ? "По-малко деца, по-дълъг живот: населението не само намалява, но и остарява." : "Fewer children, longer lives: the population is not only shrinking but getting older."}
        </p>
        {["pop-fertility", "pop-life-expectancy", "pop-median-age", "pop-share-65"].map((id) => {
          const s = getSeries(id);
          return s ? <SeriesPanel key={id} s={s} lang={lang} /> : null;
        })}
      </section>
      <ForecastDrivers lang={lang} slug="population" ids={["pop-total", "pop-births", "pop-deaths", "pop-fertility", "pop-life-expectancy", "pop-median-age", "pop-share-65"]} />
      <ByYear lang={lang} slug="population" />
      <DistrictLinks lang={lang} />
      <NextUp lang={lang} slug="population" />
      <PageMap lang={lang} />
    </main>
  );
}

function districtName(nuts3: string, lang: "bg" | "en") {
  const s = getSeries(`pop-district-${nuts3.toLowerCase()}`);
  return s ? s.title[lang].replace(/^(Население|Population): /, "") : nuts3;
}
