import Link from "next/link";
import { DISTRICT_PAGES } from "@/lib/districts";
import type { Locale } from "@/lib/i18n";
import { DISTRICTS } from "@/lib/regions";

/** Every district by name; `not` is the one already open. */
export function DistrictLinks({ lang, not }: { lang: Locale; not?: string }) {
  const bg = lang === "bg";
  const list = DISTRICT_PAGES.map((d) => ({ ...d, name: DISTRICTS[d.code][lang] })).sort((a, b) => a.name.localeCompare(b.name, lang));
  return (
    <section className="pt-14">
      <h2 className="t-h1">{not ? (bg ? "Другите области" : "The other districts") : bg ? "Вашата област отблизо" : "Your district up close"}</h2>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
        {list.filter((d) => d.slug !== not).map((d) => (
          <li key={d.slug} className="border-b border-line">
            <Link href={`/${lang}/regions/${d.slug}/`} className="block py-2.5 font-bold hover:underline">{d.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
