// GameServerHttpRoutes.ts
//
// HTTP route paths served by the game server alongside the Socket.IO engine.
// Shared between server (which serves them) and client (which fetches them) so
// the two never drift apart.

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
