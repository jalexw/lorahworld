import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { WorldManager } from "@/world/WorldManager";
import type { IAdminStore } from "@/admin/IAdminStore";

/**
 * One entry per authenticated user currently connected to the server; a
 * socket that joined a world contributes its character, a socket still in the
 * lobby contributes a bare uid. Every entry is flagged with whether that user
 * is an admin, which the lobby renders as a badge next to their name.
 *
 * Admin status is read once per list (rather than per connected user) so the
 * uncached DbAdminStore runs a single query no matter how busy the server is.
 */
export async function buildServerPlayerList(
  server: IGameServer,
  worlds: WorldManager,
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
      players.set(uid, {
        uid,
        character_id: character.character_id,
        character_name: character.character_name,
        character_appearance: character.character_appearance,
        is_admin,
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
