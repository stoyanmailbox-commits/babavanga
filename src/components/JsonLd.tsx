import { ui, type Locale } from "@/lib/i18n";
import { pageUrl } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

/** Facts about the page for search engines; "<" is escaped so the text cannot close the script. */
const JsonLd = ({ data }: { data: object }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />
);

/** Tells search engines the site's name, so results say "babavanga" and not the bare domain. */
export const SiteLd = () => (
  <JsonLd
    data={{
      "@graph": [
        { "@type": "WebSite", name: "babavanga", alternateName: ["vangababa.eu", "Баба Ванга: България в числа"], url: siteUrl.href, inLanguage: ["bg", "en"], publisher: { "@id": `${siteUrl.href}#org` } },
        { "@type": "Organization", "@id": `${siteUrl.href}#org`, name: "babavanga", url: siteUrl.href, logo: new URL("icons/icon-512.png", siteUrl).href },
      ],
    }}
  />
);

/** Where the page sits: home, then the steps down to it. */
export function TrailLd({ lang, steps }: { lang: Locale; steps: { name: string; path: string }[] }) {
  const all = [{ name: ui.siteName[lang], path: "" }, ...steps];
  return <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: all.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: pageUrl(lang, s.path) })) }} />;
}
