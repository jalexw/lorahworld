import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  defaultCameraSettings,
  THIRD_PERSON_DISTANCE_RANGE,
  THIRD_PERSON_HEIGHT_RANGE,
  THIRD_PERSON_SHOULDER_OFFSET_RANGE,
} from "@/lib/CameraSettings";

export interface ICameraSettingsStore {
  /** Third-person only: how far behind the character the camera hangs. */
  distance: number;
  /**
   * Third-person only: height above the character's feet the camera rides at
   * while the player looks level.
   */
  height: number;
  /**
   * Third-person only: how far the camera boom sits to the side of the aim
   * line — the over-the-shoulder framing. Positive is over the right
   * shoulder, negative over the left, and zero (the default) is the classic
   * dead-centre follow-cam.
   */
  shoulderOffset: number;
  setDistance: (distance: number) => void;
  setHeight: (height: number) => void;
  setShoulderOffset: (shoulderOffset: number) => void;
  resetCameraSettings: () => void;
}

function clamp(
  value: number,
  range: { readonly min: number; readonly max: number },
): number {
  return Math.min(range.max, Math.max(range.min, value));
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function cameraSettingsStorage(): StateStorage {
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
 * The player's third-person camera tuning, set from the game menu's Camera
 * section. Persisted so the framing they dialed in survives a refresh; the
 * values are re-clamped to the current ranges on rehydration, so a stored
 * setting from before a range was narrowed cannot fling the camera somewhere
 * the sliders no longer reach.
 */
const useCameraSettingsStore = create<ICameraSettingsStore>()(
  persist(
    (set) => ({
      distance: defaultCameraSettings.distance,
      height: defaultCameraSettings.height,
      shoulderOffset: defaultCameraSettings.shoulderOffset,
      setDistance: (distance: number) =>
        set({ distance: clamp(distance, THIRD_PERSON_DISTANCE_RANGE) }),
      setHeight: (height: number) =>
        set({ height: clamp(height, THIRD_PERSON_HEIGHT_RANGE) }),
      setShoulderOffset: (shoulderOffset: number) =>
        set({
          shoulderOffset: clamp(
            shoulderOffset,
            THIRD_PERSON_SHOULDER_OFFSET_RANGE,
          ),
        }),
      resetCameraSettings: () =>
        set({
          distance: defaultCameraSettings.distance,
          height: defaultCameraSettings.height,
          shoulderOffset: defaultCameraSettings.shoulderOffset,
        }),
    }),
    {
      name: "camera-settings",
      version: 1,
      storage: createJSONStorage(cameraSettingsStorage),
      merge: (persisted, current) => {
        const stored = persisted as Partial<ICameraSettingsStore> | null;
        return {
          ...current,
          distance:
            typeof stored?.distance === "number"
              ? clamp(stored.distance, THIRD_PERSON_DISTANCE_RANGE)
              : current.distance,
          height:
            typeof stored?.height === "number"
              ? clamp(stored.height, THIRD_PERSON_HEIGHT_RANGE)
              : current.height,
          // Settings stored before the shoulder offset existed simply keep
          // the default.
          shoulderOffset:
            typeof stored?.shoulderOffset === "number"
              ? clamp(stored.shoulderOffset, THIRD_PERSON_SHOULDER_OFFSET_RANGE)
              : current.shoulderOffset,
        };
      },
    },
  ),
);

export default useCameraSettingsStore;
