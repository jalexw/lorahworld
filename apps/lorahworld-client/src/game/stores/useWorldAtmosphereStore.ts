"use client";

// useWorldAtmosphereStore.ts
//
// The current world's atmosphere type and live weather, mirrored off the
// server's per-tick `timeSync` by TimeSyncProvider (only written when either
// changes, so subscribers are not churned forty times a second). The scene
// itself reads the raw timeSync store on the frame loop; this store is for
// everything that wants to *react* to the weather instead — HUD, tooling
// (the PR screenshot bot polls it through the debug handle to know when a
// weather change it requested has actually reached the client) and tests.

import { create } from "zustand";
import type {
  AtmosphereTypeId,
  WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface WorldAtmosphereSnapshot {
  world: WorldId;
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
}

export interface WorldAtmosphereStore {
  /** Latest known atmosphere + weather, or null before the first timeSync. */
  current: WorldAtmosphereSnapshot | null;
  /** Record a timeSync's atmosphere + weather; a no-op when nothing changed. */
  syncFromServer: (snapshot: WorldAtmosphereSnapshot) => void;
  clear: () => void;
}

export const useWorldAtmosphereStore = create<WorldAtmosphereStore>()(
  (set, get) => ({
    current: null,
    syncFromServer: (snapshot: WorldAtmosphereSnapshot): void => {
      const { current } = get();
      if (
        current &&
        current.world === snapshot.world &&
        current.atmosphere === snapshot.atmosphere &&
        current.weather === snapshot.weather
      ) {
        return;
      }
      set({ current: { ...snapshot } });
    },
    clear: (): void => set({ current: null }),
  }),
);

export default useWorldAtmosphereStore;
