// lens-flare-layout.ts
//
// How brightly the sun shines into the lens, how brightly each piece of the
// flare shows for it, and where along the flare's line it sits — pure, in normalized device coordinates (−1..1
// across the view each way, +y up). The flare as a whole fades as the sun
// leaves the frame (it is still there just past the edge, as on a real
// lens, and gone a little beyond); the ghosts also dim toward the edge,
// being reflections of a sun the lens sees less squarely. The places
// themselves are worked out in the vertex shader (`lens-flare-material.ts`)
// from the camera the frame is drawn with, so the flare never trails the
// sun by a frame while the view turns.

import type { ILensFlareElement } from "./lens-flare-elements";

/** The sun's place past the view's edge (|NDC|) at which the flare starts to fade, and is gone. */
export const LENS_FLARE_FRAME_FADE_START = 1 as const satisfies number;
export const LENS_FLARE_FRAME_FADE_END = 1.3 as const satisfies number;
/** How much of a ghost's brightness is left with the sun at the view's edge. */
export const LENS_FLARE_GHOST_EDGE_SHARE = 0.45 as const satisfies number;
/** The flare's overall strength (a multiplier on every element's opacity). */
export const LENS_FLARE_STRENGTH = 1 as const satisfies number;

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** What the sky says of the sun this frame (the atmosphere frame's fields). */
export interface ILensFlareSky {
  /** How much of the sun shows through the weather, in [0, 1]. */
  sun_visibility: number;
  /** How much of the sky a roof or a cave hides from the camera, in [0, 1]. */
  sky_occlusion: number;
  /** The sun's fade at the horizon, in [0, 1] (`getSunHorizonFade`). */
  horizon_fade: number;
  /** How far the ground's haze washes the view out, in [0, 1]. */
  haze: number;
  /** Whether the camera is under water. */
  underwater: boolean;
}

/**
 * How brightly the sun shines into the lens before anything stands in its
 * way, in [0, 1]: nothing with the setting off, under water, under a roof,
 * behind the weather or below the horizon.
 */
export function getLensFlareShine(enabled: boolean, sky: ILensFlareSky): number {
  if (!enabled || sky.underwater) {
    return 0;
  }
  const shine: number =
    clamp01(sky.sun_visibility) * (1 - clamp01(sky.sky_occlusion)) * clamp01(sky.horizon_fade) * (1 - clamp01(sky.haze));
  return Number.isFinite(shine) ? shine : 0;
}

/**
 * How much of the flare the sun's place in the view allows, in [0, 1]:
 * all of it inside the frame, none once it is well outside or behind the
 * camera.
 */
export function getLensFlareFraming(sun_x: number, sun_y: number, in_front: boolean): number {
  if (!in_front || !Number.isFinite(sun_x) || !Number.isFinite(sun_y)) {
    return 0;
  }
  const outside: number = Math.max(Math.abs(sun_x), Math.abs(sun_y));
  return 1 - smoothstep(LENS_FLARE_FRAME_FADE_START, LENS_FLARE_FRAME_FADE_END, outside);
}

/**
 * How much of one element is added onto the view, in [0, 1], for a sun at
 * (`sun_x`, `sun_y`) in NDC and the flare as a whole at `intensity`.
 */
export function getLensFlareElementOpacity(
  element: ILensFlareElement,
  sun_x: number,
  sun_y: number,
  intensity: number,
): number {
  const off_centre: number = Math.min(1, Math.hypot(sun_x, sun_y) / Math.SQRT2);
  const ghost: number = element.ghost ? 1 - (1 - LENS_FLARE_GHOST_EDGE_SHARE) * off_centre : 1;
  const opacity: number = element.opacity * intensity * ghost * LENS_FLARE_STRENGTH;
  return Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0;
}

/**
 * How far along the line from the sun through the middle of the view an
 * element sits, as the multiplier on the sun's NDC position its centre is
 * drawn at (the vertex shader's `aAlong`): 1 on the sun, 0 in the middle,
 * −1 mirrored on the far side.
 */
export function getLensFlareElementAlong(element: ILensFlareElement): number {
  return 1 - element.offset;
}
