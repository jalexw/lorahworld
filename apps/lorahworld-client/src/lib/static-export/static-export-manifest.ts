// static-export-manifest.ts
//
// The manifest a static export carries at its root
// (`@lorahworld/common/StaticExport`), built from what the build knows: the
// host of the export reads it to serve the pages under the right origin and
// to answer the auth session routes.

import {
  STATIC_EXPORT_MANIFEST_VERSION,
  staticExportManifestSchema,
  type StaticExportManifest,
} from "@lorahworld/common/StaticExport";
import { DEFAULT_SITE_URL } from "@/lib/config/default-site-url";

export interface StaticExportManifestInput {
  /** The client's version (its package.json). */
  clientVersion: string;
  /** The build's id (`LORAHWORLD_BUILD_ID`). */
  buildId: string;
  /**
   * `SITE_URL`: the client's public URL, whose origin the auth server has
   * registered for the app. Unset: the production site.
   */
  siteUrl: string | undefined;
  /** `SCHEMAVAULTS_CLIENT_APP_ID`. */
  clientAppId: string;
  /** `SCHEMAVAULTS_APP_ENVIRONMENT`. */
  environment: string;
  /** The auth server of that environment (or `SCHEMAVAULTS_AUTH_SERVER_URL`). */
  authServerUrl: string;
  /** The paths the pages' auth provider calls its session routes at. */
  sessionRoutes: { token: string; whoami: string; logout: string };
}

/**
 * The manifest of a static export. Throws when a value would not make a
 * manifest a host can read (a site URL that is no URL, an unknown
 * environment): better at build time than when the app opens.
 */
export function buildStaticExportManifest(input: StaticExportManifestInput): StaticExportManifest {
  let site_origin: string;
  try {
    site_origin = new URL(input.siteUrl || DEFAULT_SITE_URL).origin;
  } catch (e: unknown) {
    throw new TypeError(`SITE_URL is not a URL: '${input.siteUrl}'`, { cause: e });
  }
  return staticExportManifestSchema.parse({
    manifest_version: STATIC_EXPORT_MANIFEST_VERSION,
    client_version: input.clientVersion,
    build_id: input.buildId,
    site_origin,
    auth: {
      client_app_id: input.clientAppId,
      environment: input.environment,
      auth_server_url: input.authServerUrl,
      session_routes: input.sessionRoutes,
    },
  } satisfies Record<keyof StaticExportManifest, unknown>);
}
