"use client";

// useDungeonStatusStore.ts
//
// How far the dungeon this client is in has been cleared, as the server
// last announced (`dungeonStatus`: sent on arrival and whenever a monster of
// the dungeon's roster falls). Null outside dungeons — and cleared with the
// other world-scoped stores on every world session boundary, so leaving a
// dungeon takes its panel down.

import { create } from "zustand";
import type { AnnounceDungeonStatusEvent } from "@lorahworld/common/SocketEvents";

export interface DungeonStatusStore {
  status: AnnounceDungeonStatusEvent | null;
  setDungeonStatus: (status: AnnounceDungeonStatusEvent) => void;
  clearDungeonStatus: () => void;
}

export const useDungeonStatusStore = create<DungeonStatusStore>()((set) => ({
  status: null,
  setDungeonStatus: (status: AnnounceDungeonStatusEvent): void => set({ status }),
  clearDungeonStatus: (): void => set({ status: null }),
}));

export default useDungeonStatusStore;
