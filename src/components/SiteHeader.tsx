import Link from "next/link";
import { asset } from "@/lib/asset";
import { ui, type Locale } from "@/lib/i18n";
import { ThemeToggle } from "./ThemeToggle";
import { LangSwitch } from "./LangSwitch";
import { SiteNav } from "./SiteNav";
import { GROUPS, topics } from "@/lib/topics";

export function SiteHeader({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const groups = GROUPS.map((g) => ({
    title: g.title[lang],
    items: topics.filter((t) => t.group === g.id).map((t) => ({ href: `/${lang}/${t.slug}/`, label: t.title[lang] })),
  }));
  const links = [
    { href: `/${lang}/tools/`, label: bg ? "Инструменти" : "Tools" },
    { href: `/${lang}/methodology/`, label: bg ? "Методология" : "Methodology" },
  ];
  return (
    <>
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Link href={`/${lang}/`} className="shrink-0" aria-label="babavanga">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/brand/logo-horizontal-light-transparent.svg")} alt="babavanga" className="h-12 w-auto dark:hidden max-[359px]:h-10 sm:h-16" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/brand/logo-horizontal-dark-transparent.svg")} alt="babavanga" className="hidden h-12 w-auto dark:block max-[359px]:h-10 sm:h-16" />
      </Link>
      <nav className="flex items-center gap-2">
        <LangSwitch lang={lang} label={ui.switchLang[lang]} />
        <ThemeToggle labels={{ light: ui.themeLight[lang], dark: ui.themeDark[lang] }} />
      </nav>
    </header>
    <SiteNav label={bg ? "Теми" : "Topics"} groups={groups} links={links} />
    </>
  );
}
