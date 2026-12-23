import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { topicBySlug } from "@/lib/topics";
import { TrailLd } from "./JsonLd";
import { TopicLinks } from "./NextUp";

export type Figure = { big: string; label: string; note?: string };

/** A page that answers one question: the figure first, then the tables behind it, then where to go next. */
export function AnswerPage({ lang, topic, path, name, question, figures, intro, children, tool, topics }: { lang: Locale; topic: string; path: string; name: string; question: string; figures: Figure[]; intro: ReactNode; children: ReactNode; tool: { path: string; text: string }; topics: string[] }) {
  const up = topicBySlug(topic)!;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: up.title[lang], path: topic }, { name, path }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/${topic}/`} className="text-ink-muted underline underline-offset-2">{up.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{question}</h1>
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-8">
          {figures.map((f) => (
            <div key={f.label}>
              <p className="t-display">{f.big}</p>
              <p className="text-lg font-bold">{f.label}</p>
              {f.note && <p className="text-ink-muted">{f.note}</p>}
            </div>
          ))}
        </div>
        <div className="measure space-y-3 text-lg">{intro}</div>
      </header>
      {children}
      <section className="space-y-5 pt-14">
        <h2 className="t-h1">{lang === "bg" ? "А при вас?" : "And for you?"}</h2>
        <Link href={`/${lang}/${tool.path}/`} className="t-h2 block rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">{tool.text}</Link>
        <TopicLinks lang={lang} slugs={topics} />
      </section>
    </main>
  );
}

export const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="pb-4 pt-10 first-of-type:pt-0">
    <h2 className="t-h1">{title}</h2>
    {children}
  </section>
);
export const Note = ({ children }: { children: ReactNode }) => <p className="t-small measure mt-3 text-ink-muted">{children}</p>;
export const Source = ({ of, lang }: { of: { name: Record<Locale, string>; url: string; dataset?: string }; lang: Locale }) => (
  <a className="underline underline-offset-2" href={of.url} target="_blank" rel="noreferrer">{of.name[lang]}{of.dataset ? ` (${of.dataset})` : ""}</a>
);
