import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolList } from "@/components/ToolList";
import { alternates, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/tools">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "en" ? "Tools" : "Инструменти", alternates: alternates("tools") };
}

export default async function Tools({ params }: PageProps<"/[lang]/tools">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <header className="space-y-4 pb-10 pt-10 lg:pt-14">
        <h1 className="t-display">{lang === "bg" ? "Къде сте вие?" : "Where do you stand?"}</h1>
        <p className="measure text-lg text-ink-muted">
          {lang === "bg"
            ? "Четири бързи сметки, които поставят вашите числа до тези на останалите. Всичко се смята на вашето устройство и нищо не се изпраща."
            : "Four quick calculations that set your numbers beside everyone else's. Everything is worked out on your device and nothing is sent."}
        </p>
      </header>
      <ToolList lang={lang} />
    </main>
  );
}
