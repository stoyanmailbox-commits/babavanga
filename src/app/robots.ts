import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

// An allowlist: whoever brings readers may open every page, everyone else is asked to stay out.
// A crawler that is let in must be able to open every page, also to see a "noindex".
export const WELCOME = {
  search: ["Googlebot", "Google-InspectionTool", "Bingbot", "MicrosoftPreview", "DuckDuckBot", "Applebot", "YandexBot", "SeznamBot", "Qwantbot"],
  /** link previews in social networks and messengers */
  previews: ["facebookexternalhit", "Twitterbot", "LinkedInBot", "TelegramBot", "WhatsApp", "Viber", "Slackbot", "Discordbot"],
  /** assistants that look a page up to answer someone and name their source; not the ones that collect text for training */
  assistants: ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "DuckAssistBot", "MistralAI-User", "Meta-ExternalFetcher"],
};

/** Already shut out by "*"; named because some of them look only for their own name. */
export const TRAINING = ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Applebot-Extended", "Meta-ExternalAgent", "Bytespider", "Amazonbot", "cohere-training-data-crawler", "Diffbot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...Object.values(WELCOME).map((userAgent) => ({ userAgent, allow: "/" })),
      { userAgent: TRAINING, disallow: "/" },
      { userAgent: "*", disallow: "/" },
    ],
    sitemap: new URL("sitemap.xml", siteUrl).href,
  };
}
