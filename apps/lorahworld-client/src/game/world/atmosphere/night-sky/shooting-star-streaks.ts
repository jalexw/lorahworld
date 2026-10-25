// shooting-star-streaks.ts
//
// How the shooting stars are drawn: each burning meteor is one quad on the
// sky sphere, a streak from the tail of its trail to its head, thin at the
// tail and widest at the head, flaring in and fading out over its flight.
// The geometry holds a quad for every meteor that can burn at once and is
// rewritten in place each frame (quads with no meteor collapse to nothing),
// so drawing them allocates nothing. A great circle on the sky draws as a
// straight line through a camera, so a chord from tail to head lies exactly
// on the meteor's path. Pure apart from the buffers it fills.

import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from "three";
import { smoothstep } from "@lorahworld/common/Atmosphere";
import type { IShootingStar } from "./shooting-stars";

/** How much of its path a meteor's trail spans behind its head. */
export const SHOOTING_STAR_TRAIL_SHARE = 0.4 as const satisfies number;
/** Half the streak's width at its head and at its tail, in radians of sky. */
export const SHOOTING_STAR_HEAD_HALF_WIDTH = 0.0032 as const satisfies number;
export const SHOOTING_STAR_TAIL_HALF_WIDTH = 0.0007 as const satisfies number;

/** Clear-night star visibility below which no shooting star shows, and at which all do. */
export const SHOOTING_STARS_APPEAR_ABOVE_STAR_VISIBILITY = 0.5 as const satisfies number;
export const SHOOTING_STARS_FULL_AT_STAR_VISIBILITY = 0.9 as const satisfies number;

/**
 * How strongly shooting stars show for the stars' visibility (already
 * times what of the sky the camera can see), in [0, 1]: only on a clear,
 * dark night — none through fog, cloud or dusk.
 */
export function getShootingStarVisibility(star_visibility: number): number {
  return smoothstep(
    SHOOTING_STARS_APPEAR_ABOVE_STAR_VISIBILITY,
    SHOOTING_STARS_FULL_AT_STAR_VISIBILITY,
    star_visibility,
  );
}

/** How bright a meteor is through its flight, in [0, 1]: a quick flare, a long fade. */
export function getShootingStarEnvelope(progress: number): number {
  return smoothstep(0, 0.1, progress) * (1 - smoothstep(0.6, 1, progress));
}

/** The streak quads' geometry, with room for `capacity` meteors. */
export function createShootingStarGeometry(capacity: number): BufferGeometry {
  const geometry = new BufferGeometry();
  const along = new Float32Array(capacity * 4);
  const across = new Float32Array(capacity * 4);
  const index = new Uint16Array(capacity * 6);
  for (let i = 0; i < capacity; i++) {
    // Corners: tail left, tail right, head left, head right
    along.set([0, 0, 1, 1], i * 4);
    across.set([-1, 1, -1, 1], i * 4);
    const base: number = i * 4;
    index.set([base, base + 1, base + 2, base + 2, base + 1, base + 3], i * 6);
  }
  const position = new BufferAttribute(new Float32Array(capacity * 4 * 3), 3);
  position.setUsage(DynamicDrawUsage);
  const brightness = new BufferAttribute(new Float32Array(capacity * 4), 1);
  brightness.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setAttribute("streakAlong", new BufferAttribute(along, 1));
  geometry.setAttribute("streakAcross", new BufferAttribute(across, 1));
  geometry.setAttribute("streakBrightness", brightness);
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

function writeCorner(
  positions: Float32Array,
  corner: number,
  star: IShootingStar,
  angle: number,
  nx: number,
  ny: number,
  nz: number,
  offset: number,
): void {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  positions[corner * 3] = star.start_x * c + star.tangent_x * s + nx * offset;
  positions[corner * 3 + 1] = star.start_y * c + star.tangent_y * s + ny * offset;
  positions[corner * 3 + 2] = star.start_z * c + star.tangent_z * s + nz * offset;
}

/**
 * Write the first `count` meteors' streaks into the quads (on the unit
 * sphere; the mesh is scaled to the sky) and collapse the rest.
 */
export function writeShootingStarStreaks(
  stars: readonly IShootingStar[],
  count: number,
  positions: Float32Array,
  brightness: Float32Array,
): void {
  const capacity: number = brightness.length / 4;
  for (let i = 0; i < capacity; i++) {
    const star: IShootingStar | undefined = i < count ? stars[i] : undefined;
    if (!star) {
      positions.fill(0, i * 12, i * 12 + 12);
      brightness.fill(0, i * 4, i * 4 + 4);
      continue;
    }
    const head: number = star.length * star.progress;
    const tail: number = star.length * Math.max(0, star.progress - SHOOTING_STAR_TRAIL_SHARE);
    // Across the path: the normal of the great circle it flies along
    const nx: number = star.start_y * star.tangent_z - star.start_z * star.tangent_y;
    const ny: number = star.start_z * star.tangent_x - star.start_x * star.tangent_z;
    const nz: number = star.start_x * star.tangent_y - star.start_y * star.tangent_x;
    writeCorner(positions, i * 4, star, tail, nx, ny, nz, -SHOOTING_STAR_TAIL_HALF_WIDTH);
    writeCorner(positions, i * 4 + 1, star, tail, nx, ny, nz, SHOOTING_STAR_TAIL_HALF_WIDTH);
    writeCorner(positions, i * 4 + 2, star, head, nx, ny, nz, -SHOOTING_STAR_HEAD_HALF_WIDTH);
    writeCorner(positions, i * 4 + 3, star, head, nx, ny, nz, SHOOTING_STAR_HEAD_HALF_WIDTH);
    brightness.fill(star.brightness * getShootingStarEnvelope(star.progress), i * 4, i * 4 + 4);
  }
}
