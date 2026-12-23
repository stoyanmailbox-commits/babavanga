import Link from "next/link";
import { headline } from "@/lib/cards";
import type { Locale } from "@/lib/i18n";
import { MORE } from "@/lib/more";
import { AFTER_TOPIC } from "@/lib/next";
import { toolBySlug } from "@/lib/tools";
import { topicBySlug } from "@/lib/topics";
import { changeText } from "./SeriesPanel";
import { polarity, toneText } from "./tone";

/** Topics as questions, each with its latest figure as the reason to open it. */
export function TopicLinks({ lang, slugs }: { lang: Locale; slugs: string[] }) {
  const bg = lang === "bg";
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {slugs.map((slug) => {
        const t = topicBySlug(slug)!;
        const { s, obs, show } = headline(t, lang);
        const change = t.headline.mode === "change" ? changeText({ ...s, observations: obs }, 1, lang) : null;
        return (
          <li key={slug}>
            <Link href={`/${lang}/${slug}/`} className="flex h-full flex-col gap-3 rounded-2xl bg-surface p-5 transition-shadow hover:shadow-[0_0_0_2px_var(--ink)]">
              <span className="text-lg font-bold leading-snug">{t.question[lang]}</span>
              <span className="mt-auto">
                <span className={`block text-3xl font-extrabold tracking-tight ${change ? toneText(change.v, polarity(s.id)) : ""}`}>{change ? change.text : show(obs.at(-1)!.value)}</span>
                <span className="t-small text-ink-muted">{t.headline.label[lang]}{change ? (bg ? ", за 1 година" : ", over 1 year") : ""}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The end of a topic page: first what the figures mean for the reader, then the questions that follow. */
export function NextUp({ lang, slug }: { lang: Locale; slug: string }) {
  const bg = lang === "bg";
  const { tools, topics } = AFTER_TOPIC[slug];
  return (
    <>
    {MORE[slug] && (
      <section className="pt-14">
        <h2 className="t-h1">{bg ? "Още по темата" : "More on this"}</h2>
        <ul className="mt-5 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {MORE[slug].map((m) => (
            <li key={m.path} className="border-b border-line"><Link href={`/${lang}/${m.path}/`} className="block py-3 text-lg font-bold hover:underline">{m.name[lang]}</Link></li>
          ))}
        </ul>
      </section>
    )}
    <section className="space-y-5 pt-14">
      <h2 className="t-h1">{bg ? "А при вас?" : "And for you?"}</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {tools.map((x) => {
          const t = toolBySlug(x)!;
          return (
            <li key={x}>
              <Link href={`/${lang}/tools/${x}/`} className="flex h-full flex-col gap-2 rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">
                <span className="t-h2 text-balance">{t.title[lang]}</span>
                <span className="opacity-80">{t.lead[lang]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <TopicLinks lang={lang} slugs={topics} />
    </section>
    </>
  );
}
