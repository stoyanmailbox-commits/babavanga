import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

// Crawling is always allowed: a crawler has to open a page to see its "noindex".
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("sitemap.xml", siteUrl).href };
}
