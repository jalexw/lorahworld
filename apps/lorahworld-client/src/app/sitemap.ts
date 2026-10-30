import type { MetadataRoute } from "next";
import { connection } from "next/server";
import getSiteUrl from "@/lib/config/SiteUrl";
import { buildSitemap } from "@/lib/site-indexing";

/**
 * /sitemap.xml: the title screen, the wiki and the offline character editor
 * (`lib/site-indexing.ts`). Rendered per request so a deployment's `SITE_URL`
 * is read at runtime, like the rest of the app's server config.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return buildSitemap(getSiteUrl());
}
