import { GAME_SERVER_API_SERVER_ID_ROUTE } from "@lorahworld/common/GameServerHttpRoutes";
import { type ApiServerId, apiServerIdSchema } from "@schemavaults/auth-server-sdk";

/**
 * Query a game server for its SchemaVaults API server id. The client needs this
 * before connecting so it can acquire an access token scoped to the correct
 * audience (the server validates the token against this exact id).
 *
 * @param game_server_url Base URL of the game server (e.g. `http://host:4269`).
 * @returns The server's `api_server_id`.
 */
export default async function fetchGameServerApiServerId(
  game_server_url: string,
): Promise<string> {
  const url = new URL(GAME_SERVER_API_SERVER_ID_ROUTE, game_server_url);
  const response = await fetch(url, { method: "GET" });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch game server API server id (HTTP ${response.status}) from '${url.toString()}'`,
    );
  }
  const response_body = await response.json();
  if (typeof response_body !== 'object' || response_body === null) {
    throw new TypeError(
      `Expected 'response_body' from endpoint '${url.toString()}' to be an object!`,
      { cause: `Received type ${typeof response_body}` }
    );
  }

  if (!("api_server_id" in response_body) || typeof response_body.api_server_id !== 'string') {
    throw new TypeError(
      `Expected 'response_body.api_server_id' to be a string!`,
      { cause: `Received type ${typeof response_body}` }
    );
  }

  const parsed = await apiServerIdSchema.safeParseAsync(response_body.api_server_id);
  if (!parsed.success) {
    throw new TypeError(
      "Game server returned an unexpected API server id response.",
      { cause: parsed.error },
    );
  }
  return parsed.data satisfies ApiServerId;
}
