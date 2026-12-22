import type { Metadata } from "next";
import "./globals.css";
import { ThemeScript } from "@/components/ThemeScript";

export const metadata: Metadata = { title: "404 · babavanga", robots: { index: false } };

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Served for any unknown address, so it cannot know the language: both, Bulgarian first. */
export default function GlobalNotFound() {
  const link = "inline-block rounded-full border border-line px-4 py-2 font-semibold hover:bg-surface-2";
  return (
    <html lang="bg" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh bg-bg text-ink">
        <main className="mx-auto w-full max-w-6xl space-y-10 px-5 py-16 sm:px-8">
          <div className="space-y-4">
            <h1 className="t-h1">Тази страница я няма</h1>
            <p className="measure text-lg text-ink-muted">Адресът е сгрешен или страницата е преместена.</p>
            <a className={link} href={`${base}/bg/`}>Всички теми</a>
          </div>
          <div className="space-y-4" lang="en">
            <h2 className="t-h2">This page does not exist</h2>
            <p className="measure text-ink-muted">The address is wrong or the page has moved.</p>
            <a className={link} href={`${base}/en/`}>All topics</a>
          </div>
        </main>
      </body>
    </html>
  );
}
