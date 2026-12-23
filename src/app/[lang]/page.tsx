import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteLd } from "@/components/JsonLd";
import { PageMap } from "@/components/PageMap";
import { TopicCards } from "@/components/TopicCards";
import { ToolList } from "@/components/ToolList";
import { PayTool } from "@/components/tools/PayTool";
import { card } from "@/lib/cards";
import { isLocale, ui } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { payData } from "@/lib/tools";
import { GROUPS, topics } from "@/lib/topics";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const title = lang === "bg" ? "babavanga: България в числа. Заплати, цени, жилища" : "babavanga: Bulgaria in numbers. Pay, prices, homes";
  return pageMeta(lang, "", { title, description: ui.tagline[lang] }, true);
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <SiteLd />
      <section className="space-y-8 pb-16 pt-8 lg:pt-12">
        <h1 className="t-display text-balance">{bg ? "България в числа. Къде сте вие?" : "Bulgaria in numbers. Where are you?"}</h1>
        <PayTool lang={lang} data={payData(lang)} />
      </section>

      <section aria-labelledby="topics" className="pb-16">
        <h2 id="topics" className="t-h1 mb-5">{bg ? "Как се промени България" : "How Bulgaria has changed"}</h2>
        <TopicCards lang={lang} cards={topics.map((t) => card(t, lang))} groups={GROUPS.map((g) => ({ id: g.id, title: g.title[lang] }))} />
        <p className="t-small measure mt-5 flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
          <span><b className="text-good">{bg ? "Зелено" : "Green"}</b> {bg ? "е промяна към по-добро" : "is a change for the better"}</span>
          <span><b className="text-bad">{bg ? "Червено" : "Red"}</b> {bg ? "е промяна към по-лошо" : "is a change for the worse"}</span>
          <span><b className="text-gold-text">{bg ? "Златно" : "Gold"}</b> {bg ? "е прогноза, всичко останало е измерено" : "is a forecast, everything else is measured"}</span>
        </p>
      </section>

      <section aria-labelledby="tools">
        <h2 id="tools" className="t-h1 mb-5">{bg ? "Сметнете за себе си" : "Work it out for yourself"}</h2>
        <ToolList lang={lang} without="pay" />
      </section>
      <PageMap lang={lang} />
    </main>
  );
}
