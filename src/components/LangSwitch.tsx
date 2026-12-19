"use client";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export function LangSwitch({ lang, label }: { lang: Locale; label: string }) {
  const other: Locale = lang === "bg" ? "en" : "bg";
  return (
    <Link
      href={`/${other}/`}
      hrefLang={other}
      lang={other}
      onClick={() => { try { localStorage.setItem("bv-lang", other); } catch {} }}
      className="rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
    >
      {label}
    </Link>
  );
}
