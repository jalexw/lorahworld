import { z } from "zod";
import { GAME_SERVER_API_SERVER_ID_ROUTE } from "@lorahworld/common/GameServerHttpRoutes";

const apiServerIdResponseSchema = z.object({
  api_server_id: z.string().uuid(),
});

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
  const parsed = apiServerIdResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error(
      "Game server returned an unexpected API server id response.",
      { cause: parsed.error },
    );
  }
  return parsed.data.api_server_id;
}
