import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  DEFAULT_RENDER_DISTANCE,
  clampRenderDistanceSetting,
} from "@/lib/RenderDistance";

export interface IRenderDistanceStore {
  /**
   * How many chunks around the player the client streams and keeps loaded
   * (the game menu's render distance slider). The effective value is further
   * clamped to the connected server's `client_max_render_distance` — see
   * lib/RenderDistance.ts.
   */
  renderDistance: number;
  setRenderDistance: (renderDistance: number) => void;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function renderDistanceStorage(): StateStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }
  const memory = new Map<string, string>();
  return {
    getItem: (name: string): string | null => memory.get(name) ?? null,
    setItem: (name: string, value: string): void => {
      memory.set(name, value);
    },
    removeItem: (name: string): void => {
      memory.delete(name);
    },
  };
}

/**
 * The player's render distance setting, persisted like the camera settings.
 * Re-clamped on rehydration so a stored value from before the bounds
 * changed cannot ask the server for absurd amounts of terrain.
 */
const useRenderDistanceStore = create<IRenderDistanceStore>()(
  persist(
    (set) => ({
      renderDistance: DEFAULT_RENDER_DISTANCE,
      setRenderDistance: (renderDistance: number) =>
        set({ renderDistance: clampRenderDistanceSetting(renderDistance) }),
    }),
    {
      name: "render-distance",
      version: 1,
      storage: createJSONStorage(renderDistanceStorage),
      merge: (persisted, current) => {
        const stored = persisted as Partial<IRenderDistanceStore> | null;
        return {
          ...current,
          renderDistance:
            typeof stored?.renderDistance === "number"
              ? clampRenderDistanceSetting(stored.renderDistance)
              : current.renderDistance,
        };
      },
    },
  ),
);

export default useRenderDistanceStore;
