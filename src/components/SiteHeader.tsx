import Link from "next/link";
import { asset } from "@/lib/asset";
import { ui, type Locale } from "@/lib/i18n";
import { ThemeToggle } from "./ThemeToggle";
import { LangSwitch } from "./LangSwitch";
import { SiteNav } from "./SiteNav";
import { liveTopics } from "@/lib/topics";

export function SiteHeader({ lang }: { lang: Locale }) {
  const items = [
    { href: `/${lang}/`, label: lang === "bg" ? "Всички теми" : "All topics" },
    ...liveTopics().map((t) => ({ href: `/${lang}/${t.slug}/`, label: t.title[lang] })),
    { href: `/${lang}/methodology/`, label: lang === "bg" ? "Методология" : "Methodology" },
  ];
  return (
    <>
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Link href={`/${lang}/`} className="shrink-0" aria-label="babavanga">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/brand/logo-horizontal-light-transparent.svg")} alt="babavanga" className="h-12 w-auto dark:hidden sm:h-16" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/brand/logo-horizontal-dark-transparent.svg")} alt="babavanga" className="hidden h-12 w-auto dark:block sm:h-16" />
      </Link>
      <nav className="flex items-center gap-2">
        <LangSwitch lang={lang} label={ui.switchLang[lang]} />
        <ThemeToggle labels={{ light: ui.themeLight[lang], dark: ui.themeDark[lang] }} />
      </nav>
    </header>
    <SiteNav items={items} />
    </>
  );
}
