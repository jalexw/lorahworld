import "server-only";

import { z } from "zod";
import assertHttpsInProduction from "@/lib/assertHttpsInProduction";

/** Where the client is served in production, unless `SITE_URL` says otherwise. */
export const DEFAULT_SITE_URL = "https://lorahworld.jalexw.ca" as const satisfies string;

/** Where `bun run dev` serves the client. */
const DEVELOPMENT_SITE_URL = "http://localhost:4268" as const satisfies string;

const urlSchema = z.string().url().refine(assertHttpsInProduction);

/**
 * The client's own public origin, without a trailing slash — robots.txt and
 * the sitemap must give absolute URLs. `SITE_URL` sets it for a deployment
 * under another domain; otherwise it is the production site, or the local
 * dev server in a development build.
 */
export default function getSiteUrl(): string {
  const configured: string | undefined = process.env.SITE_URL;
  if (!configured) {
    return process.env.NODE_ENV === "development" ? DEVELOPMENT_SITE_URL : DEFAULT_SITE_URL;
  }
  const parsed = urlSchema.safeParse(configured);
  if (!parsed.success) {
    throw new TypeError("Failed to load SITE_URL.", { cause: parsed.error });
  }
  return parsed.data.replace(/\/+$/, "");
}
