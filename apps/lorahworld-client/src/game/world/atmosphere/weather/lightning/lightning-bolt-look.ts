// lightning-bolt-look.ts
//
// How a lightning bolt is drawn over its strike's short life: how thick
// (thicker far off, so a distant bolt stays a few pixels wide), how bright
// at each instant (the sky flash's own flicker — a first stroke, a return
// stroke, a flicker — over a faint afterglow of the channel, so the bolt
// does not vanish between strokes), and where its foot stands. Pure.

import {
  getLightningFlashProfile,
  LIGHTNING_FLASH_MS,
  LIGHTNING_MAX_DISTANCE,
  LIGHTNING_MIN_DISTANCE,
  type ILightningStrike,
} from "../../lightning";

/** How far below the ground under the camera a bolt's foot reaches. */
export const LIGHTNING_FOOT_DEPTH = 12 as const satisfies number;
/** The faint glow the channel keeps between the flash's strokes, as a share of the strike. */
export const LIGHTNING_AFTERGLOW = 0.18 as const satisfies number;

/** How thick a bolt is drawn at a distance (world units). */
export function getLightningBoltWidth(distance: number): number {
  return 0.6 + Math.max(0, distance) * 0.008;
}

/** A strike's brightness `since_ms` after it struck, in [0, 1]. */
export function getLightningBoltIntensity(strike: ILightningStrike, since_ms: number): number {
  if (!(since_ms >= 0) || since_ms >= LIGHTNING_FLASH_MS) {
    return 0;
  }
  const afterglow: number = LIGHTNING_AFTERGLOW * (1 - since_ms / LIGHTNING_FLASH_MS);
  return Math.max(getLightningFlashProfile(since_ms), afterglow) * strike.brightness;
}

/** How far out a strike lands, in [0, 1] from the nearest to the farthest a strike can. */
export function getLightningReach(strike: ILightningStrike): number {
  const reach: number =
    (strike.distance - LIGHTNING_MIN_DISTANCE) / (LIGHTNING_MAX_DISTANCE - LIGHTNING_MIN_DISTANCE);
  return Math.min(1, Math.max(0, reach));
}

/**
 * The height of a bolt's foot: below the ground under the camera (the strike
 * lands somewhere out at the horizon, where the hills hide its foot), or
 * below the camera itself off the loaded terrain.
 */
export function getLightningFootHeight(camera_ground_height: number, camera_y: number): number {
  return (Number.isFinite(camera_ground_height) ? camera_ground_height : camera_y - 2) - LIGHTNING_FOOT_DEPTH;
}
