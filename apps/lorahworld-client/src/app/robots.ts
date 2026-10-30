import type { MetadataRoute } from "next";
import { connection } from "next/server";
import getSiteUrl from "@/lib/config/SiteUrl";
import { buildRobots } from "@/lib/site-indexing";

/**
 * /robots.txt: crawl the public pages, not the signed-in ones, and find them
 * in the sitemap (`lib/site-indexing.ts`). Rendered per request so a
 * deployment's `SITE_URL` is read at runtime.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return buildRobots(getSiteUrl());
}
