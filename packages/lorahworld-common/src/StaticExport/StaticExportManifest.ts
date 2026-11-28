// StaticExportManifest.ts
//
// What a static export of the client says about itself, in
// `lorahworld-static-export.json` at the export's root. The client's static
// build (apps/lorahworld-client/scripts/build-static-export.ts) writes it;
// whatever hosts the export — the desktop app's main process
// (apps/lorahworld-desktop) — reads it to learn which origin the pages must
// be served under and how to answer the auth session routes the export
// cannot hold itself.

import { z } from "zod";

/** The manifest's file name, at the root of the export. */
export const STATIC_EXPORT_MANIFEST_FILE = "lorahworld-static-export.json" as const;

/** Bumped whenever a host written for the old shape could not serve the new one. */
export const STATIC_EXPORT_MANIFEST_VERSION = 1 as const;

/** An origin: scheme and host (with a port, if any), no path. */
const originSchema = z
  .string()
  .url()
  .refine((value: string): boolean => {
    try {
      return new URL(value).origin === value;
    } catch {
      return false;
    }
  }, "Expected an origin (scheme://host[:port]) with no path or trailing slash");

const routePathSchema = z.string().regex(/^\/[^?#]*$/, "Expected a path starting with '/'");

export const staticExportManifestSchema = z.object({
  manifest_version: z.literal(STATIC_EXPORT_MANIFEST_VERSION),
  /** The client's own version (its package.json). */
  client_version: z.string().min(1),
  /** The id of the build the pages came from (`NEXT_PUBLIC_LORAHWORLD_BUILD_ID`). */
  build_id: z.string().min(1),
  /**
   * The origin the pages must be served under: the sign-in's redirect is
   * `<site_origin>/auth/authorize`, and the auth server accepts it only at
   * the origin registered for the client app.
   */
  site_origin: originSchema,
  auth: z.object({
    /** The client app's id at the auth server (`SCHEMAVAULTS_CLIENT_APP_ID`). */
    client_app_id: z.string().min(1),
    /** The SchemaVaults environment the pages were built for. */
    environment: z.enum(["development", "test", "staging", "production"]),
    /** The auth server's own origin: where the sign-in pages live. */
    auth_server_url: z.string().url(),
    /**
     * The same-origin auth session routes the pages call. An export holds no
     * route handlers, so its host answers these three itself.
     */
    session_routes: z.object({
      /** `POST`: redeems authorization codes and refreshes tokens. */
      token: routePathSchema,
      /** `GET`: the signed-in user. */
      whoami: routePathSchema,
      /** `POST`: ends the session. */
      logout: routePathSchema,
    }),
  }),
});

export type StaticExportManifest = z.infer<typeof staticExportManifestSchema>;

/**
 * Reads a manifest from the JSON text of its file. Throws when the text is
 * not a manifest this version understands: a host must not guess at an
 * export it cannot serve.
 */
export function parseStaticExportManifest(json: string): StaticExportManifest {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (e: unknown) {
    throw new TypeError(`${STATIC_EXPORT_MANIFEST_FILE} is not valid JSON.`, { cause: e });
  }
  const parsed = staticExportManifestSchema.safeParse(value);
  if (!parsed.success) {
    throw new TypeError(
      `${STATIC_EXPORT_MANIFEST_FILE} is not a version ${STATIC_EXPORT_MANIFEST_VERSION} static export manifest: ${parsed.error.message}`,
      { cause: parsed.error },
    );
  }
  return parsed.data;
}
