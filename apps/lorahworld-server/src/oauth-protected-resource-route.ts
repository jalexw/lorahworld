// oauth-protected-resource-route.ts
//
// The game server's OAuth 2.0 Protected Resource Metadata (RFC 9728) at
// `/.well-known/oauth-protected-resource`: tells an OAuth client that starts
// from nothing but the game server's URL which SchemaVaults auth server issues
// its access tokens and which `resource` URL to request them for. The document
// itself is built and served by @schemavaults/auth-server-sdk's route; this
// module only decides which requests reach it.

import type { SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import {
  createOAuthProtectedResourceMetadataRoute,
  OAUTH_PROTECTED_RESOURCE_WELL_KNOWN_PATH,
} from "@schemavaults/auth-server-sdk/oauth-protected-resource";

/** `resource_name` of the metadata, shown to users by OAuth clients. */
export const OAUTH_PROTECTED_RESOURCE_NAME = "Lorahworld game server" as const;

/**
 * Whether a request path belongs to the metadata route: the bare well-known
 * path, or the well-known path suffixed with a resource path (RFC 9728 §3.1;
 * the SDK route answers 404 when the suffix is not this server's resource).
 */
export function isOAuthProtectedResourceMetadataPath(pathname: string): boolean {
  return (
    pathname === OAUTH_PROTECTED_RESOURCE_WELL_KNOWN_PATH ||
    pathname.startsWith(`${OAUTH_PROTECTED_RESOURCE_WELL_KNOWN_PATH}/`)
  );
}

export type OAuthProtectedResourceRequestHandler = (req: Request) => Promise<Response>;

/**
 * Build the handler for requests matching
 * {@link isOAuthProtectedResourceMetadataPath}: `OPTIONS` answers CORS
 * preflights, anything else the public, cacheable metadata document — or a
 * 404 while no resource URL is configured (the server then publishes none).
 */
export function createOAuthProtectedResourceRequestHandler(opts: {
  /** `config.resource_url` (`SCHEMAVAULTS_RESOURCE_URL`). */
  resource_url: string | null;
  environment: SchemaVaultsAppEnvironment;
}): OAuthProtectedResourceRequestHandler {
  const { GET, OPTIONS } = createOAuthProtectedResourceMetadataRoute({
    // Left undefined when unset, the route falls back to the (equally unset)
    // environment variable and answers 404.
    resource: opts.resource_url ?? undefined,
    environment: opts.environment,
    resource_name: OAUTH_PROTECTED_RESOURCE_NAME,
  });
  return (req: Request): Promise<Response> =>
    req.method === "OPTIONS" ? OPTIONS(req) : GET(req);
}
