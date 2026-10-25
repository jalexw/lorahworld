// moon-shading.ts
//
// The geometry behind the moon's phases as the night sky draws them. The
// moon is a ball lit by the sun: its disc faces the viewer, and a point on
// the disc is lit when the ball's surface there faces the sun. So the lit
// part grows and shrinks with how far the moon stands from the sun on the
// sky — a thin crescent beside it, half lit a quarter of the sky away, full
// opposite it — and always faces the sun: a waxing moon (east of the sun,
// in the evening) is lit on its sunward, western side and a waning one on
// its eastern side, without the phase ever being consulted. The moon
// shader (`moon-material.ts`) runs the same sum per pixel; this is that sum
// in TypeScript, plus the disc's frame on the sky, its tint and its glow.
// Pure, so it is unit-testable.

import { Vector3 } from "three";
import { smoothstep } from "@lorahworld/common/Atmosphere";
import type { Vec3 } from "../celestial-sphere";

/** How wide the moon's disc looks, as an angle across the sky in radians. */
export const MOON_DISC_ANGULAR_SIZE = 0.13 as const satisfies number;
/**
 * How wide its glow reaches. Its innermost ring (`MOON_GLOW_RINGS`) must
 * still reach past the disc's edge.
 */
export const MOON_GLOW_ANGULAR_SIZE = 0.3 as const satisfies number;

/**
 * How soft the terminator is, in the light's units (the surface's cosine
 * to the sun): pixels within this of the shadow line are part lit, so the
 * line steps across the disc a pixel at a time without a hard flicker.
 */
export const MOON_TERMINATOR_SOFTNESS = 0.06 as const satisfies number;

const WORLD_UP = new Vector3(0, 1, 0);
const FALLBACK_RIGHT = new Vector3(1, 0, 0);

/**
 * The moon's disc frame for a moon in `moon_direction`: `toward` points
 * back at the viewer (the disc's face), `right` and `up` lie across the
 * disc as the viewer sees it — `up` toward the zenith, `right` to the
 * viewer's right. The same frame three's `lookAt` gives an object facing
 * the camera, so the disc mesh is turned by it.
 */
export function writeMoonDiscFrame(
  moon_direction: Vector3,
  right: Vector3,
  up: Vector3,
  toward: Vector3,
): void {
  toward.copy(moon_direction).negate().normalize();
  right.crossVectors(WORLD_UP, toward);
  if (right.lengthSq() < 1e-8) {
    right.copy(FALLBACK_RIGHT);
  }
  right.normalize();
  up.crossVectors(toward, right).normalize();
}

/** The sun's direction in a disc frame: (along right, along up, toward the viewer). */
export function writeSunInMoonDiscFrame(
  sun_direction: Vector3,
  right: Vector3,
  up: Vector3,
  toward: Vector3,
  out: Vector3,
): Vector3 {
  return out.set(sun_direction.dot(right), sun_direction.dot(up), sun_direction.dot(toward));
}

/**
 * How directly the sun shines on the moon at a point of its disc — `u` to
 * the right, `v` up, both in [-1, 1] — given the sun in the disc frame:
 * positive where it is lit. The ball's surface there faces
 * (u, v, √(1 − u² − v²)).
 */
export function getMoonSurfaceLight(u: number, v: number, sun_local: Vec3): number {
  const w: number = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  return u * sun_local[0] + v * sun_local[1] + w * sun_local[2];
}

/** How lit a disc point is, in [0, 1] (the shader's soft terminator). */
export function getMoonSurfaceLitShare(u: number, v: number, sun_local: Vec3): number {
  return smoothstep(-MOON_TERMINATOR_SOFTNESS, MOON_TERMINATOR_SOFTNESS, getMoonSurfaceLight(u, v, sun_local));
}

/** The moon's tint high in the sky, low on the horizon, and as a blood moon. */
export const MOON_TINT_HIGH: Vec3 = [0.97, 0.99, 1];
export const MOON_TINT_LOW: Vec3 = [1, 0.8, 0.58];
export const MOON_TINT_BLOOD: Vec3 = [1, 0.26, 0.17];
/** Height above which the moon has lost its warm horizon tint. */
export const MOON_TINT_HIGH_ABOVE_HEIGHT = 0.35 as const satisfies number;

/**
 * A multiplier on the moon's colors (sRGB), written into `out`: silver
 * overhead, amber near the horizon, and toward a deep red by `blood` in
 * [0, 1].
 */
export function writeMoonTint(
  moon_height: number,
  blood: number,
  out: [number, number, number],
): [number, number, number] {
  const t: number = smoothstep(0, MOON_TINT_HIGH_ABOVE_HEIGHT, moon_height);
  const b: number = Math.min(1, Math.max(0, blood));
  for (let i = 0; i < 3; i++) {
    const natural: number = MOON_TINT_LOW[i]! + (MOON_TINT_HIGH[i]! - MOON_TINT_LOW[i]!) * t;
    out[i] = natural + (MOON_TINT_BLOOD[i]! - natural) * b;
  }
  return out;
}

/** {@link writeMoonTint} into a fresh array. */
export function getMoonTint(moon_height: number, blood: number): Vec3 {
  return writeMoonTint(moon_height, blood, [1, 1, 1]);
}

/**
 * How strongly the moon's glow shows, in [0, 1]: as much as the moon does,
 * by how much of it is lit (a new moon has none), and only once the day
 * has faded — by day an added glow would only whiten the blue sky.
 */
export function getMoonGlowOpacity(moon_opacity: number, illumination: number, daylight: number): number {
  const lit: number = Math.min(1, Math.max(0, illumination));
  return moon_opacity * lit * Math.sqrt(lit) * (1 - smoothstep(0.15, 0.6, daylight));
}

/**
 * How solidly the moon's unlit part is drawn, in [0, 1] of the moon's own
 * opacity: it only has to hide the stars behind it, so it follows how
 * strongly they show and is gone by day, when its sky-colored fill could
 * only show up as a patch.
 */
export function getMoonDarkSideCover(star_visibility: number): number {
  return Math.min(1, Math.max(0, star_visibility * 1.5));
}
