// useGraphicsSettingsStore.ts
//
// The player's graphics settings from the game menu's "Graphics" rows:
// shadows on or off, their quality, bloom (`game/bloom/`), the sun's lens
// flare, and the resolution the canvas draws at
// (`lib/ResolutionScale.ts`). Persisted like the render distance;
// the stored values are re-parsed on rehydration so a corrupted entry falls
// back to the defaults. Turning shadows on or off changes every lit
// shader, so the game canvas compiles the new set before switching (see
// `world/atmosphere/lights/ShadowSettingsController.tsx`); the quality only
// resizes the shadow map.

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  DEFAULT_LENS_FLARE_ENABLED,
  DEFAULT_SHADOW_QUALITY,
  DEFAULT_SHADOWS_ENABLED,
  defaultBloomEnabled,
  shadowQualitySchema,
  type ShadowQuality,
} from "@/lib/GraphicsSettings";
import { COARSE_POINTER_MEDIA_QUERY } from "@/lib/InputDevice";
import {
  DEFAULT_RESOLUTION_SCALE,
  resolutionScaleSchema,
  type ResolutionScale,
} from "@/lib/ResolutionScale";

export interface IGraphicsSettingsStore {
  /** Whether the sun and the moon cast shadows. */
  shadows: boolean;
  /** How sharp and how far the shadows are (see `SHADOW_QUALITY_SETTINGS`). */
  shadowQuality: ShadowQuality;
  /** How many pixels the canvas draws: "auto" follows the frame rate (see `game/resolution/`). */
  resolutionScale: ResolutionScale;
  /** Whether bright things glow into what is round them (see `game/bloom/`). */
  bloom: boolean;
  /** Whether the sun flares in the lens (see `world/atmosphere/lens-flare/`). */
  lensFlare: boolean;
  setShadows: (shadows: boolean) => void;
  setShadowQuality: (quality: ShadowQuality) => void;
  setResolutionScale: (scale: ResolutionScale) => void;
  setBloom: (bloom: boolean) => void;
  setLensFlare: (lensFlare: boolean) => void;
}

/** Whether this device's primary pointer is a finger (false where there is no DOM). */
function isTouchFirstDevice(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(COARSE_POINTER_MEDIA_QUERY).matches
    : false;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function graphicsSettingsStorage(): StateStorage {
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

const useGraphicsSettingsStore = create<IGraphicsSettingsStore>()(
  persist(
    (set) => ({
      shadows: DEFAULT_SHADOWS_ENABLED,
      shadowQuality: DEFAULT_SHADOW_QUALITY,
      resolutionScale: DEFAULT_RESOLUTION_SCALE,
      bloom: defaultBloomEnabled(isTouchFirstDevice()),
      lensFlare: DEFAULT_LENS_FLARE_ENABLED,
      setBloom: (bloom: boolean) => set({ bloom: bloom === true }),
      setLensFlare: (lensFlare: boolean) => set({ lensFlare: lensFlare === true }),
      setShadows: (shadows: boolean) => set({ shadows: shadows === true }),
      setShadowQuality: (quality: ShadowQuality) => {
        const parsed = shadowQualitySchema.safeParse(quality);
        if (parsed.success) {
          set({ shadowQuality: parsed.data });
        }
      },
      setResolutionScale: (scale: ResolutionScale) => {
        const parsed = resolutionScaleSchema.safeParse(scale);
        if (parsed.success) {
          set({ resolutionScale: parsed.data });
        }
      },
    }),
    {
      name: "graphics-settings",
      version: 1,
      storage: createJSONStorage(graphicsSettingsStorage),
      merge: (persisted, current) => {
        const stored = persisted as Partial<IGraphicsSettingsStore> | null;
        const quality = shadowQualitySchema.safeParse(stored?.shadowQuality);
        const resolution = resolutionScaleSchema.safeParse(stored?.resolutionScale);
        return {
          ...current,
          shadows: typeof stored?.shadows === "boolean" ? stored.shadows : current.shadows,
          shadowQuality: quality.success ? quality.data : current.shadowQuality,
          resolutionScale: resolution.success ? resolution.data : current.resolutionScale,
          bloom: typeof stored?.bloom === "boolean" ? stored.bloom : current.bloom,
          lensFlare: typeof stored?.lensFlare === "boolean" ? stored.lensFlare : current.lensFlare,
        };
      },
    },
  ),
);

export default useGraphicsSettingsStore;
