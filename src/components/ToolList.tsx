import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { TOOLS } from "@/lib/tools";

/** The tools as large plain links; `without` leaves out the one already on the page. */
export function ToolList({ lang, without }: { lang: Locale; without?: string }) {
  const list = TOOLS.filter((t) => t.slug !== without);
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((t, i) => (
        // when one tool would be left alone on the last row, the first takes a row of its own
        <li key={t.slug} className={i ? undefined : `${list.length % 2 ? "sm:col-span-2" : ""} ${list.length % 3 === 1 ? "lg:col-span-3" : "lg:col-span-1"}`}>
          <Link href={`/${lang}/tools/${t.slug}/`} className="group flex h-full flex-col gap-2 rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">
            <span className="t-h2 text-balance">{t.title[lang]}</span>
            <span className="opacity-80">{t.lead[lang]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
