import { describe, expect, it } from "vitest";
import www from "../www-redirect/index.js";

const to = (url: string) => {
  const r = www.fetch(new Request(url));
  return [r.status, r.headers.get("location")];
};
describe("www", () => {
  it("sends every address to the same page without www", () => {
    expect(to("https://www.vangababa.eu/")).toEqual([301, "https://vangababa.eu/"]);
    expect(to("http://www.vangababa.eu/bg/gdp/?a=1&b=2")).toEqual([301, "https://vangababa.eu/bg/gdp/?a=1&b=2"]);
  });
  it("never leaves the site", () => {
    expect(to("https://www.vangababa.eu//example.com/x")[1]).toBe("https://vangababa.eu//example.com/x");
  });
});
