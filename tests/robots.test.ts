import { describe, expect, it } from "vitest";
import robots, { TRAINING } from "../src/app/robots";

const rules = [robots().rules].flat();
/** The rule a crawler follows: the one with its own name, else "*". */
const rule = (name: string) => rules.find((r) => [r.userAgent].flat().includes(name)) ?? rules.find((r) => r.userAgent === "*")!;
const letIn = (name: string) => rule(name).allow === "/" && rule(name).disallow === undefined;

describe("robots.txt", () => {
  it("lets in search engines, link previews and assistants that cite", () => {
    for (const n of ["Googlebot", "Google-InspectionTool", "Bingbot", "Applebot", "DuckDuckBot", "facebookexternalhit", "Viber", "ChatGPT-User"]) expect(letIn(n), n).toBe(true);
  });
  it("shuts out training crawlers and everyone unnamed", () => {
    for (const n of [...TRAINING, "AhrefsBot", "python-requests"]) expect(rule(n).disallow, n).toBe("/");
  });
  it("names each crawler once and points to the sitemap", () => {
    const names = rules.flatMap((r) => r.userAgent);
    expect(new Set(names).size).toBe(names.length);
    expect(robots().sitemap).toMatch(/^https:.*\/sitemap\.xml$/);
  });
});
