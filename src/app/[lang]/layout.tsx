import type { Metadata, Viewport } from "next";
import { Noto_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { isLocale, locales, ui } from "@/lib/i18n";
import { ThemeScript } from "@/components/ThemeScript";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "600", "700", "800"],
});

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const l = isLocale(lang) ? lang : "bg";
  return {
    title: { default: l === "bg" ? "babavanga — България в числа и какво следва" : "babavanga — Bulgaria in numbers, and what comes next", template: "%s · babavanga" },
    description: ui.tagline[l],
    metadataBase: new URL("https://stoyanmailbox-commits.github.io/babavanga/"),
    // under review: stay out of search engines until ALLOW_INDEXING=true is set at build time
    robots: process.env.ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
    openGraph: { images: ["og-image.png"], locale: l === "bg" ? "bg_BG" : "en_GB" },
    alternates: { languages: { bg: "/bg/", en: "/en/" } },
    manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.webmanifest`,
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1e7" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1b2c" },
  ],
};

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${noto.variable} antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-ink">
        <SiteHeader lang={lang} />
        {children}
        <SiteFooter lang={lang} />
      </body>
    </html>
  );
}
