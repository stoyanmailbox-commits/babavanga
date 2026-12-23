import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastDrivers } from "@/components/ForecastDrivers";
import { ByYear } from "@/components/ByYear";
import { DistrictRanking } from "@/components/DistrictLinks";
import { TrailLd } from "@/components/JsonLd";
import { NextUp } from "@/components/NextUp";
import { PageMap } from "@/components/PageMap";
import { isLocale, locales } from "@/lib/i18n";
import { getSeries } from "@/lib/data";
import { topicMeta } from "@/lib/seo";
import { genericTopics, topicBySlug } from "@/lib/topics";
import { headline } from "@/lib/cards";
import { MixBars } from "@/components/MixBars";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";
import { TopicHero } from "@/components/TopicHero";
import { ForecastChart } from "@/components/charts/ForecastChart";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => genericTopics().map((t) => ({ lang, topic: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[topic]">): Promise<Metadata> {
  const { lang, topic } = await params;
  const t = topicBySlug(topic);
  return t && isLocale(lang) ? topicMeta(topic, lang) : {};
}

export default async function TopicPage({ params }: PageProps<"/[lang]/[topic]">) {
  const { lang, topic } = await params;
  const t = topicBySlug(topic);
  if (!isLocale(lang) || !t || t.custom) notFound();
  const { s, obs } = headline(t, lang);
  const window = (freq: string) => (freq === "M" ? 120 : freq === "Q" ? 48 : undefined);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: t.title[lang], path: t.slug }]} />
      <header className="grid gap-8 pb-10 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <TopicHero t={t} lang={lang}>
          {t.lead && <p className="measure text-ink-muted">{t.lead[lang]}</p>}
        </TopicHero>
        <div className="min-w-0">
          {/* a rolling total has no forecast of its own: the monthly chart below carries it */}
          <ForecastChart lang={lang} history={obs} forecast={t.headline.sum12 ? null : s.forecast} unit={s.unit[lang]} decimals={s.decimals} window={window(s.freq)} height={340} labels={chartLabels(lang)} />
          <SourceLine s={s} lang={lang} />
        </div>
      </header>
      {t.sections?.map((sec) => (
        <section key={sec.title.en} className="pt-8">
          <h2 className="t-h1">{sec.title[lang]}</h2>
          {sec.lead && <p className="measure mt-2 text-lg text-ink-muted">{sec.lead[lang]}</p>}
          <div className="mt-6">
            {sec.series?.map((id) => {
              const x = getSeries(id);
              return x ? <SeriesPanel key={id} s={x} lang={lang} window={window(x.freq)} /> : null;
            })}
            {sec.bars && <MixBars bars={sec.bars} lang={lang} />}
          </div>
        </section>
      ))}
      <ForecastDrivers lang={lang} slug={t.slug} ids={[t.headline.series, ...(t.sections ?? []).flatMap((sec) => sec.series ?? [])]} />
      <ByYear lang={lang} slug={t.slug} />
      {t.slug === "regions" && <DistrictRanking lang={lang} />}
      <NextUp lang={lang} slug={t.slug} />
      <PageMap lang={lang} />
    </main>
  );
}
