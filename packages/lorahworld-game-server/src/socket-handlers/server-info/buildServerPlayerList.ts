import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import { getGameModeDefinition } from "@lorahworld/common/GameModes";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { WorldManager } from "@/world/WorldManager";
import type { IAdminStore } from "@/admin/IAdminStore";

/** What the list asks the WorldManager about each connected socket. */
export type TServerPlayerListWorlds = Pick<
  WorldManager,
  "getSocketCharacter" | "getSocketWorldId" | "getPlayerGameMode"
>;

/**
 * One entry per authenticated user currently connected to the server; a
 * socket that joined a world contributes its character and the world it is
 * in, a socket still in the lobby contributes a bare uid. Every entry is
 * flagged with whether that user is an admin, which the lobby renders as a
 * badge next to their name. A player nobody may see (a spectator) is listed
 * without their world, so the list cannot give their whereabouts away.
 *
 * Admin status is read once per list (rather than per connected user) so the
 * uncached DbAdminStore runs a single query no matter how busy the server is.
 */
export async function buildServerPlayerList(
  server: IGameServer,
  worlds: TServerPlayerListWorlds,
  admins: IAdminStore,
): Promise<AnnounceServerPlayerListEvent> {
  type PlayerEntry = AnnounceServerPlayerListEvent["players"][number];
  const adminUids = new Set<string>(await admins.list());
  const players = new Map<string, PlayerEntry>();
  for (const connected of server.of("/").sockets.values()) {
    const uid: string | undefined = connected.data.uid;
    if (!uid) {
      continue;
    }
    const is_admin: boolean = adminUids.has(uid);
    const character = worlds.getSocketCharacter(connected.id);
    if (character) {
      const world: string | null = worlds.getSocketWorldId(connected.id);
      const seen: boolean = getGameModeDefinition(worlds.getPlayerGameMode(uid)).visible;
      players.set(uid, {
        uid,
        character_id: character.character_id,
        character_name: character.character_name,
        character_appearance: character.character_appearance,
        is_admin,
        ...(world !== null && seen ? { world } : {}),
      });
    } else if (!players.has(uid)) {
      players.set(uid, { uid, is_admin });
    }
  }
  return {
    type: "serverPlayerList",
    server_timestamp: Date.now(),
    players: [...players.values()],
  };
}

export default buildServerPlayerList;
