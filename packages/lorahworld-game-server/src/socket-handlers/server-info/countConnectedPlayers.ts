import type { IGameServer } from "@/transport/GameServerTransport";

/**
 * How many distinct authenticated users are connected, in a world or in the
 * lobby (a user with two tabs open counts once).
 */
export function countConnectedPlayers(server: IGameServer): number {
  const uids = new Set<string>();
  for (const connected of server.of("/").sockets.values()) {
    const uid: string | undefined = connected.data.uid;
    if (uid) {
      uids.add(uid);
    }
  }
  return uids.size;
}

export default countConnectedPlayers;
