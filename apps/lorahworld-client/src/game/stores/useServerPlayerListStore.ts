"use client";

import { create } from "zustand";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";

/** One player connected to the server, as the server's player list has them. */
export type ServerPlayerListEntry = AnnounceServerPlayerListEvent["players"][number];

/**
 * Everyone connected to the game server — in a world or in the lobby — as
 * the server last listed them (`serverPlayerList`: the answer to the
 * connection's first query, then again whenever someone connects, joins or
 * leaves a world, or disconnects). Connection-scoped: filled by
 * `GameServerPlayerListWatcher` and emptied when the connection goes away,
 * so the lobby's list, the in-game player list (Tab), the admin badge and
 * the chat's name completion all read the one copy.
 */
export interface IServerPlayerListStore {
  /** Null until the first list arrives. */
  players: readonly ServerPlayerListEntry[] | null;
  /** The server's timestamp on the list held, so a late, older one is ignored. */
  server_timestamp: number | null;
  setPlayerList: (event: AnnounceServerPlayerListEvent) => void;
  clearPlayerList: () => void;
}

const useServerPlayerListStore = create<IServerPlayerListStore>((set, get) => ({
  players: null,
  server_timestamp: null,
  setPlayerList: (event: AnnounceServerPlayerListEvent): void => {
    const held: number | null = get().server_timestamp;
    if (held !== null && event.server_timestamp < held) {
      return;
    }
    set({ players: event.players, server_timestamp: event.server_timestamp });
  },
  clearPlayerList: (): void => {
    set({ players: null, server_timestamp: null });
  },
}));

export default useServerPlayerListStore;
