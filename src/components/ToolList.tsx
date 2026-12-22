import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { TOOLS } from "@/lib/tools";

/** The tools as large plain links; `without` leaves out the one already on the page. */
export function ToolList({ lang, without }: { lang: Locale; without?: string }) {
  const list = TOOLS.filter((t) => t.slug !== without);
  return (
    <ul className={`grid gap-4 ${list.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
      {list.map((t) => (
        <li key={t.slug}>
          <Link href={`/${lang}/tools/${t.slug}/`} className="group flex h-full flex-col gap-2 rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">
            <span className="t-h2 text-balance">{t.title[lang]}</span>
            <span className="opacity-80">{t.lead[lang]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
