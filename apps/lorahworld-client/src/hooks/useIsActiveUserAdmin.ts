"use client";

import useGameServerPlayerList, {
  type IConnectedPlayer,
} from "@/hooks/useGameServerPlayerList";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * Whether the server considers the active user an admin, read from the server
 * player list (every connected user's entry carries `is_admin`). Null while
 * the list has not arrived yet. Display-only: privileged commands are gated
 * server-side regardless of what this reports.
 */
export default function useIsActiveUserAdmin(): boolean | null {
  const players: readonly IConnectedPlayer[] | null = useGameServerPlayerList();
  const activeUserUid: string = useActiveUserUid();
  if (players === null) {
    return null;
  }
  const self: IConnectedPlayer | undefined = players.find(
    (player: IConnectedPlayer): boolean => player.uid === activeUserUid,
  );
  return self?.is_admin ?? false;
}
