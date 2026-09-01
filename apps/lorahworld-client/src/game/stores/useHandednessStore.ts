import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  DEFAULT_HANDEDNESS,
  handednessSchema,
  type Handedness,
} from "@/lib/Handedness";

export interface IHandednessStore {
  /** Which hand the equipped item is shown in (see {@link Handedness}). */
  handedness: Handedness;
  setHandedness: (handedness: Handedness) => void;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function handednessStorage(): StateStorage {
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
 * The player's handedness setting, from the game menu's "Primary Hand"
 * select. Persisted so it survives a refresh; the stored value is re-parsed
 * on rehydration so a corrupted entry falls back to the default instead of
 * rendering the view model nowhere.
 */
const useHandednessStore = create<IHandednessStore>()(
  persist(
    (set) => ({
      handedness: DEFAULT_HANDEDNESS,
      setHandedness: (handedness: Handedness) => {
        const parsed = handednessSchema.safeParse(handedness);
        if (parsed.success) {
          set({ handedness: parsed.data });
        }
      },
    }),
    {
      name: "handedness",
      version: 1,
      storage: createJSONStorage(handednessStorage),
      merge: (persisted, current) => {
        const stored = persisted as Partial<IHandednessStore> | null;
        const parsed = handednessSchema.safeParse(stored?.handedness);
        return {
          ...current,
          handedness: parsed.success ? parsed.data : current.handedness,
        };
      },
    },
  ),
);

export default useHandednessStore;
