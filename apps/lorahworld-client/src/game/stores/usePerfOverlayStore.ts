import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

export interface IPerfOverlayStore {
  /**
   * Whether the performance overlay (F3, or the game menu toggle) is shown.
   * While it is, the renderer also runs GPU timer queries.
   */
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function perfOverlayStorage(): StateStorage {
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

/** Persisted, so someone chasing a hitch keeps the overlay across reloads. */
const usePerfOverlayStore = create<IPerfOverlayStore>()(
  persist(
    (set) => ({
      open: false,
      setOpen: (open: boolean) => set({ open }),
      toggle: () => set((state) => ({ open: !state.open })),
    }),
    {
      name: "perf-overlay",
      version: 1,
      storage: createJSONStorage(perfOverlayStorage),
      partialize: (state) => ({ open: state.open }),
    },
  ),
);

export default usePerfOverlayStore;
