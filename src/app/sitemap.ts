import type { MetadataRoute } from "next";
import { allPages, languages, pageUrl } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return allPages().map(({ lang, path, changed }) => ({ url: pageUrl(lang, path), lastModified: changed, alternates: { languages: languages(path) } }));
}
