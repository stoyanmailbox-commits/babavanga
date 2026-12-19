import { isLocale, ui } from "@/lib/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const l = isLocale(lang) ? lang : "bg";
  return (
    <main className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <p className="measure text-ink-muted">{ui.tagline[l]}</p>
    </main>
  );
}
