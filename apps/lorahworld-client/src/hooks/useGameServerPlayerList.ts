"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import useServerPlayerListStore from "@/stores/useServerPlayerListStore";

export interface IConnectedPlayer {
  uid: string;
  character_id?: string | undefined;
  character_name?: string | undefined;
  /** How the character looks, so the lobby can draw the player's headshot. */
  character_appearance?: PlayerAppearanceDefinition | undefined;
  /** Whether the server considers this player an admin, so the lobby can badge them. */
  is_admin: boolean;
  /** The world they are playing in; unset in the lobby (and for an unseen player). */
  world?: WorldId | undefined;
}

/**
 * Everyone connected to the game server, kept current by the connection's
 * `GameServerPlayerListWatcher`; null until the server's first list arrives.
 */
export default function useGameServerPlayerList(): readonly IConnectedPlayer[] | null {
  return useServerPlayerListStore((state) => state.players);
}
