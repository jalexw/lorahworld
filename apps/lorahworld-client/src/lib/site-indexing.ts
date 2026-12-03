// site-indexing.ts
//
// What search engines are told about the client: the public pages listed in
// sitemap.xml (the title screen, the desktop app's downloads, every wiki page
// and the tools the wiki links out to — the same navigation lists the wiki
// renders, so a new wiki page is listed by itself) and the robots.txt rules keeping crawlers out of the
// pages that need an account or a game server. `app/sitemap.ts` and
// `app/robots.ts` hand these the site's origin.

import type { MetadataRoute } from "next";
import {
  DOCS_HOME_HREF,
  DOCS_NAVIGATION,
  DOCS_TOOL_LINKS,
} from "@/components/docs/docs-navigation";

/** Routes behind sign-in (the `(authenticated)` group, the generated auth pages): never crawled. */
export const PRIVATE_ROUTE_PREFIXES = [
  "/connect",
  "/game/",
  "/auth/",
] as const satisfies readonly string[];

interface IPublicPage {
  path: string;
  priority: number;
}

/** Every page anyone can open without an account, most important first. */
export function listPublicPages(): IPublicPage[] {
  return [
    { path: "/", priority: 1 },
    { path: "/downloads", priority: 0.8 },
    ...DOCS_NAVIGATION.map((entry) => ({
      path: entry.href,
      priority: entry.href === DOCS_HOME_HREF ? 0.8 : 0.7,
    })),
    ...DOCS_TOOL_LINKS.map((entry) => ({ path: entry.href, priority: 0.5 })),
  ];
}

/** An absolute URL on the site: ("https://example.com", "/docs") → "https://example.com/docs". */
export function siteUrlFor(siteUrl: string, path: string): string {
  return path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`;
}

/** The sitemap: every public page, absolute. */
export function buildSitemap(siteUrl: string): MetadataRoute.Sitemap {
  return listPublicPages().map(({ path, priority }) => ({
    url: siteUrlFor(siteUrl, path),
    changeFrequency: "weekly",
    priority,
  }));
}

/** robots.txt: everything but the signed-in routes, and where the sitemap is. */
export function buildRobots(siteUrl: string): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PRIVATE_ROUTE_PREFIXES] }],
    sitemap: siteUrlFor(siteUrl, "/sitemap.xml"),
  };
}
