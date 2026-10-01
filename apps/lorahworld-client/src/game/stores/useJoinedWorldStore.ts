"use client";

// useJoinedWorldStore.ts
//
// The world the server last placed this client's player into, as announced
// by `worldJoined` — known from the join itself, before the player has
// spawned. Null outside a world session (before the first join, and from a
// world swap or deletion until the next join lands).

import { create } from "zustand";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface JoinedWorldStore {
  world: WorldId | null;
  setJoinedWorld: (world: WorldId) => void;
  clearJoinedWorld: () => void;
}

export const useJoinedWorldStore = create<JoinedWorldStore>()((set) => ({
  world: null,
  setJoinedWorld: (world: WorldId): void => set({ world }),
  clearJoinedWorld: (): void => set({ world: null }),
}));

export default useJoinedWorldStore;
