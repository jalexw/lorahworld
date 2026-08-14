"use client";

// useWorldRejoinStore.ts
//
// Forces a full leave-and-rejoin of the game world without navigating away
// from /game/play. The play page keys its provider subtree on
// `rejoin_generation`, so bumping it unmounts everything below (running the
// normal leave cleanup: playerLeave, loading-state reset) and mounts it
// fresh, which re-runs the whole join flow from scratch — exactly as if the
// player had gone to the lobby and pressed play again, minus the lobby.
//
// Used when the world the player is in is deleted with a `worldDeleted`
// destination of another world (the regenerated default world): the client
// clears its world-scoped stores and rejoins in place.

import { create } from "zustand";

export interface WorldRejoinStore {
  /** Which incarnation of the joined world this client is playing. */
  rejoin_generation: number;
  /** Leave the current world and rejoin from scratch (see module docs). */
  requestWorldRejoin: () => void;
}

export const useWorldRejoinStore = create<WorldRejoinStore>()((set) => ({
  rejoin_generation: 0,
  requestWorldRejoin: () =>
    set((state) => ({ rejoin_generation: state.rejoin_generation + 1 })),
}));

export default useWorldRejoinStore;
