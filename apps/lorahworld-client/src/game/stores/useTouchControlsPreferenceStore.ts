import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  DEFAULT_TOUCH_CONTROLS_PREFERENCE,
  touchControlsPreferenceSchema,
  type TouchControlsPreference,
} from "@/lib/InputDevice";

export interface ITouchControlsPreferenceStore {
  /** The game menu's "Touch controls" choice (see {@link TouchControlsPreference}). */
  preference: TouchControlsPreference;
  setPreference: (preference: TouchControlsPreference) => void;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function touchControlsPreferenceStorage(): StateStorage {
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
 * Whether the player wants the touch controls regardless of their device
 * (always / never), or leaves it to the device (the default). Persisted so
 * the choice survives a refresh; the stored value is re-parsed on
 * rehydration so a corrupted entry falls back to automatic.
 */
const useTouchControlsPreferenceStore = create<ITouchControlsPreferenceStore>()(
  persist(
    (set) => ({
      preference: DEFAULT_TOUCH_CONTROLS_PREFERENCE,
      setPreference: (preference: TouchControlsPreference) => {
        const parsed = touchControlsPreferenceSchema.safeParse(preference);
        if (parsed.success) {
          set({ preference: parsed.data });
        }
      },
    }),
    {
      name: "touch-controls",
      version: 1,
      storage: createJSONStorage(touchControlsPreferenceStorage),
      merge: (persisted, current) => {
        const stored = persisted as Partial<ITouchControlsPreferenceStore> | null;
        const parsed = touchControlsPreferenceSchema.safeParse(stored?.preference);
        return {
          ...current,
          preference: parsed.success ? parsed.data : current.preference,
        };
      },
    },
  ),
);

export default useTouchControlsPreferenceStore;
