import Link from "next/link";
import { lastUpdated } from "@/lib/data";
import { ui, type Locale } from "@/lib/i18n";
import { POPULAR } from "@/lib/more";

export function SiteFooter({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const iso = lastUpdated();
  const when = iso ? new Date(iso).toLocaleDateString(bg ? "bg-BG" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" }) : "–";
  return (
    <footer className="mx-auto mt-16 w-full max-w-6xl border-t border-line px-5 py-8 sm:px-8">
      <nav aria-label={bg ? "Често търсени" : "Often looked up"} className="mb-6">
        <p className="text-sm font-bold">{bg ? "Често търсени" : "Often looked up"}</p>
        <ul className="mt-2 grid grid-cols-2 gap-x-6 text-sm sm:grid-cols-3 lg:grid-cols-5">
          {POPULAR.map((p) => <li key={p.path}><Link href={`/${lang}/${p.path}/`} className="block py-1.5 hover:underline">{p.name[lang]}</Link></li>)}
        </ul>
      </nav>
      <div className="t-small flex flex-col gap-3 text-ink-muted sm:flex-row sm:justify-between">
        <p className="measure">
          {ui.updated[lang]}: {when.replace(/\.$/, "")}. {bg ? "Данните се проверяват автоматично всеки работен ден. babavanga не е свързан с НСИ, БНБ или Евростат." : "Data are checked automatically every working day. babavanga is not affiliated with NSI, BNB or Eurostat."}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href={`/${lang}/methodology/`} className="underline underline-offset-2">
            {bg ? "Методология" : "Methodology"}
          </Link>
          <Link href={`/${lang}/terms/`} className="underline underline-offset-2">
            {bg ? "Условия за ползване" : "Terms of use"}
          </Link>
          <a href="https://github.com/stoyanmailbox-commits/babavanga" className="underline underline-offset-2">
            {bg ? "Код и данни" : "Code and data"}
          </a>
        </p>
      </div>
    </footer>
  );
}
