import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternates, isLocale, locales } from "@/lib/i18n";
import { getSeries } from "@/lib/data";
import { genericTopics, topicBySlug } from "@/lib/topics";
import { SeriesPanel } from "@/components/SeriesPanel";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => genericTopics().map((t) => ({ lang, topic: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[topic]">): Promise<Metadata> {
  const { lang, topic } = await params;
  const t = topicBySlug(topic);
  return t && isLocale(lang) ? { title: t.title[lang], description: t.lead?.[lang], alternates: alternates(topic) } : {};
}

export default async function TopicPage({ params }: PageProps<"/[lang]/[topic]">) {
  const { lang, topic } = await params;
  const t = topicBySlug(topic);
  if (!isLocale(lang) || !t || t.status !== "live" || t.custom) notFound();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <header className="space-y-4 pb-6 pt-10 lg:pt-14">
        <p className="text-sm font-semibold text-ink-muted">{t.title[lang]}</p>
        <h1 className="t-h1 measure text-balance">{t.question[lang]}</h1>
        {t.lead && <p className="measure text-lg text-ink-muted">{t.lead[lang]}</p>}
      </header>
      {t.sections?.map((sec) => (
        <section key={sec.title.en} className="pt-8">
          <h2 className="t-h2">{sec.title[lang]}</h2>
          {sec.lead && <p className="measure mt-2 text-ink-muted">{sec.lead[lang]}</p>}
          <div className="mt-4">
            {sec.series.map((id) => {
              const s = getSeries(id);
              return s ? <SeriesPanel key={id} s={s} lang={lang} window={s.freq === "M" ? 120 : s.freq === "Q" ? 48 : undefined} /> : null;
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
