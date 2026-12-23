import { describe, expect, it } from "vitest";
import { locales } from "../src/lib/i18n";
import { AFTER_TOOL, AFTER_TOPIC } from "../src/lib/next";
import { DISTRICT_PAGES } from "../src/lib/districts";
import { allPages, districtSeo, languages, minWageSeo, pageUrl, toolSeo, topicSeo } from "../src/lib/seo";
import { TOOLS } from "../src/lib/tools";
import { topicBySlug, topics } from "../src/lib/topics";

const heads = locales.flatMap((l) => [...topics.map((t) => ({ id: `${l}/${t.slug}`, ...topicSeo(t, l) })), ...TOOLS.map((t) => ({ id: `${l}/tools/${t.slug}`, ...toolSeo(t.slug, l) })), ...DISTRICT_PAGES.map((d) => ({ id: `${l}/regions/${d.slug}`, ...districtSeo(d.code, l) })), { id: `${l}/minimum-wage`, ...minWageSeo(l) }]);

describe("search engine texts", () => {
  it("gives every page a title and description of its own", () => {
    expect(new Set(heads.map((h) => h.title)).size).toBe(heads.length);
    expect(new Set(heads.map((h) => h.description)).size).toBe(heads.length);
  });
  it("keeps titles short enough to show whole and leaves no placeholder", () => {
    for (const h of heads) {
      expect(h.title.length, h.id).toBeLessThanOrEqual(56);
      expect(h.title + h.description, h.id).not.toMatch(/[{}]|undefined|NaN|\.\./);
      expect(h.description.length, h.id).toBeGreaterThan(40);
    }
  });
  // source credits only, never promotional text
  it("does not name the statistics office", () => {
    for (const h of heads) expect(h.title + h.description, h.id).not.toMatch(/НСИ|\bNSI\b/);
  });
  it("lists every page once, with both languages", () => {
    const urls = allPages().map((p) => pageUrl(p.lang, p.path));
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.length).toBe(2 * (topics.length + TOOLS.length + 4 + 28));
    expect(urls.every((u) => u.endsWith("/"))).toBe(true);
    expect(languages("housing")["x-default"]).toBe(pageUrl("en", "housing"));
  });
});

describe("where to go next", () => {
  it("covers every topic and tool with links that exist and do not point back", () => {
    expect(Object.keys(AFTER_TOPIC).sort()).toEqual(topics.map((t) => t.slug).sort());
    for (const [slug, next] of Object.entries(AFTER_TOPIC)) {
      expect(next.topics).not.toContain(slug);
      expect(next.topics.every((s) => topicBySlug(s)), slug).toBe(true);
    }
    for (const t of TOOLS) expect(AFTER_TOOL[t.slug].every((s) => topicBySlug(s)), t.slug).toBe(true);
    // each topic is reachable from at least one other
    const linked = new Set(Object.values(AFTER_TOPIC).flatMap((n) => n.topics));
    expect(topics.filter((t) => !linked.has(t.slug)).map((t) => t.slug)).toEqual([]);
  });
});
