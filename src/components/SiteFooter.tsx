import Link from "next/link";
import { lastUpdated } from "@/lib/data";
import { ui, type Locale } from "@/lib/i18n";

export function SiteFooter({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const iso = lastUpdated();
  const when = iso ? new Date(iso).toLocaleDateString(bg ? "bg-BG" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" }) : "–";
  return (
    <footer className="mx-auto mt-16 w-full max-w-6xl border-t border-line px-5 py-8 sm:px-8">
      <div className="t-small flex flex-col gap-3 text-ink-muted sm:flex-row sm:justify-between">
        <p className="measure">
          {ui.updated[lang]}: {when}. {bg ? "Данните се проверяват автоматично всеки работен ден. babavanga не е свързан с НСИ, БНБ или Евростат." : "Data are checked automatically every working day. babavanga is not affiliated with NSI, BNB or Eurostat."}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href={`/${lang}/minimum-wage/`} className="underline underline-offset-2">
            {bg ? "Минимална заплата" : "Minimum wage"}
          </Link>
          <Link href={`/${lang}/regions/`} className="underline underline-offset-2">
            {bg ? "Области" : "Districts"}
          </Link>
          <Link href={`/${lang}/methodology/`} className="underline underline-offset-2">
            {bg ? "Методология" : "Methodology"}
          </Link>
          <a href="https://github.com/stoyanmailbox-commits/babavanga" className="underline underline-offset-2">
            {bg ? "Код и данни" : "Code and data"}
          </a>
        </p>
      </div>
    </footer>
  );
}
