import { describe, expect, test } from "bun:test";
import { DOCS_NAVIGATION, DOCS_TOOL_LINKS } from "@/components/docs/docs-navigation";
import {
  buildRobots,
  buildSitemap,
  listPublicPages,
  PRIVATE_ROUTE_PREFIXES,
  siteUrlFor,
} from "./site-indexing";

const SITE = "https://lorahworld.example" as const;

describe("site indexing", () => {
  test("lists the title screen, the downloads, every wiki page and the wiki's tools once each", () => {
    const paths: string[] = listPublicPages().map((page) => page.path);
    expect(paths[0]).toBe("/");
    expect(paths).toContain("/downloads");
    for (const entry of [...DOCS_NAVIGATION, ...DOCS_TOOL_LINKS]) {
      expect(paths).toContain(entry.href);
    }
    expect(new Set(paths).size).toBe(paths.length);
  });

  test("never lists a page behind sign-in", () => {
    for (const { path } of listPublicPages()) {
      expect(PRIVATE_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix))).toBe(false);
    }
  });

  test("gives the sitemap absolute URLs", () => {
    const urls: string[] = buildSitemap(SITE).map((entry) => entry.url);
    expect(urls).toContain(`${SITE}/`);
    expect(urls).toContain(`${SITE}/docs/spells`);
    expect(urls.every((url) => url.startsWith(`${SITE}/`))).toBe(true);
  });

  test("keeps crawlers out of the signed-in routes and points them at the sitemap", () => {
    const robots = buildRobots(SITE);
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`);
    expect(robots.rules).toEqual([
      { userAgent: "*", allow: "/", disallow: ["/connect", "/game/", "/auth/"] },
    ]);
  });

  test("joins the origin and a path", () => {
    expect(siteUrlFor(SITE, "/")).toBe(`${SITE}/`);
    expect(siteUrlFor(SITE, "/docs")).toBe(`${SITE}/docs`);
  });
});
