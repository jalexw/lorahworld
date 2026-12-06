// GraphicsSettings.ts
//
// The game menu's graphics settings: whether the sun (or the moon) casts
// shadows, and how sharp and how far they reach; whether bright things
// bloom; whether the sun flares in the lens. Shadows are off by default
// — every lit pixel samples the shadow map while they are on, and the
// world is drawn a second time into it from the light — so a player turns
// them on where their machine has the room. Bloom is a few small passes
// over a copy of the finished frame (`game/bloom/`): on by default with a
// mouse, off on touch-first devices, whose GPUs feel a mid-frame copy most.
// The lens flare is a handful of sprites and is on everywhere. Pure data;
// the persisted choice lives in `stores/useGraphicsSettingsStore.ts`.

import { z } from "zod";

export const shadowQualitySchema = z.enum(["low", "medium", "high"]);

export type ShadowQuality = z.infer<typeof shadowQualitySchema>;

export const SHADOW_QUALITY_LABELS: Record<ShadowQuality, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export interface IShadowQualitySettings {
  /** The shadow map's width and height, in texels. */
  map_size: number;
  /**
   * How wide a square of the world round the camera is shadowed, in world
   * units (the shadow camera's orthographic frustum, centred a little ahead
   * of the camera). One texel covers `extent / map_size` units.
   */
  extent: number;
  /** Whether characters and mobs cast shadows too (blocks always do). */
  characters_cast: boolean;
}

export const SHADOW_QUALITY_SETTINGS: Readonly<Record<ShadowQuality, IShadowQualitySettings>> = {
  low: { map_size: 1024, extent: 40, characters_cast: false },
  medium: { map_size: 2048, extent: 50, characters_cast: true },
  high: { map_size: 4096, extent: 60, characters_cast: true },
};

export const DEFAULT_SHADOWS_ENABLED = false as const satisfies boolean;
export const DEFAULT_LENS_FLARE_ENABLED = true as const satisfies boolean;

/**
 * Whether bloom starts on: everywhere but on touch-first devices (a
 * phone, a tablet — `COARSE_POINTER_MEDIA_QUERY`), where the player can
 * still turn it on.
 */
export function defaultBloomEnabled(coarse_pointer: boolean): boolean {
  return !coarse_pointer;
}
export const DEFAULT_SHADOW_QUALITY: ShadowQuality = "medium";

/** World units one shadow map texel covers at a quality. */
export function getShadowTexelSize(quality: ShadowQuality): number {
  const { extent, map_size } = SHADOW_QUALITY_SETTINGS[quality];
  return extent / map_size;
}
