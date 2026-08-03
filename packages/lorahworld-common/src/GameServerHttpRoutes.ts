// GameServerHttpRoutes.ts
//
// HTTP route paths on the game server origin. Most are served by the game
// server app itself alongside the Socket.IO engine; the healthcheck routes
// below are split across the production stack (game server, deploy webhook
// sidecar, nginx) so the client can tell which layer is down. Shared between
// the servers (which serve them) and client (which fetches them) so the two
// never drift apart.

/**
 * Unauthenticated discovery endpoint that reports the game server's
 * SchemaVaults API server id. The client fetches this before connecting so it
 * can acquire an access token scoped to the correct audience (the client may
 * connect to arbitrary game server URLs, so the audience must come from the
 * server rather than from client-side configuration).
 *
 * Responds with JSON: `{ "api_server_id": "<uuid>" }`.
 */
export const GAME_SERVER_API_SERVER_ID_ROUTE = "/lorahworld.api-server-id" as const;

/**
 * Unauthenticated healthcheck served by the game server app. Responding at
 * all means the server finished booting (migrations ran, worlds ready) and is
 * accepting connections.
 *
 * Responds with JSON: `{ "status": "ok" }`.
 */
export const GAME_SERVER_HEALTHCHECK_ROUTE = "/lorahworld.healthz" as const;

/**
 * Unauthenticated healthcheck served by the deploy webhook sidecar
 * (apps/lorahworld-deploy-webhook — zero-dependency by design, so it
 * redeclares this path locally instead of importing this constant; keep the
 * two in sync). In production nginx proxies exactly this path to the sidecar
 * on loopback. A `deploy.state` of `"running"` means an update is in progress,
 * i.e. the game server being down is expected and temporary.
 *
 * Responds with JSON:
 * `{ "status": "ok", "deploy": { "state": "idle" | "running", "queued": boolean } }`.
 */
export const DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE = "/lorahworld.updater-healthz" as const;

/**
 * Healthcheck answered directly by the nginx reverse proxy in production
 * (deploy/nginx/*.conf.template) without touching any upstream. Responding
 * means the VM and nginx are up, even while the game server or the deploy
 * webhook are down. Not served by any app, so expect a 404 (or connection
 * failure) when connecting to a game server directly without nginx in front.
 *
 * Responds with JSON: `{ "status": "ok" }`.
 */
export const NGINX_HEALTHCHECK_ROUTE = "/lorahworld.nginx-healthz" as const;
