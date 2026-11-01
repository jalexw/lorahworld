import { BufferAttribute, type BufferGeometry } from "three";

/**
 * Hair is shaded per vertex: every style's geometry carries a grey `color`
 * attribute the hair material multiplies the appearance's hair colour by
 * (`vertexColors`). Locks shade themselves (darker at the roots and on
 * their undersides, sun-lightened at the tips); anything else — the
 * shadowed under-layer the locks lie on, a bun, a tie — takes a flat shade.
 */

/** The hair's own colour. */
export const FULL_SHADE: number = 1;

/** The under-layer the locks lie on: in their shadow, so the gaps read as depth. */
export const UNDERLAYER_SHADE: number = 0.55;

/** A hair tie: a darker band than the hair it gathers. */
export const TIE_SHADE: number = 0.6;

/** `geometry` with every vertex shaded `shade` (replacing any shading it had). */
export function shadeHairPart(geometry: BufferGeometry, shade: number): BufferGeometry {
  const count: number = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3).fill(shade);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

/** `geometry`, given the full shade wherever it carries no shading of its own. */
export function ensureHairShade(geometry: BufferGeometry): BufferGeometry {
  return geometry.getAttribute("color") ? geometry : shadeHairPart(geometry, FULL_SHADE);
}

/** 0 → 1 between `from` and `to`, eased at both ends. */
export function smoothRamp(value: number, from: number, to: number): number {
  const t: number = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * How a lock is shaded along its length (`t` 0 at the root, 1 at the tip):
 * darker where it grows out of the head, its own colour along its length
 * and a touch lighter at the ends.
 */
export function lockShadeAlong(t: number): number {
  return 0.74 + 0.26 * smoothRamp(t, 0, 0.3) + 0.06 * smoothRamp(t, 0.6, 1);
}

/**
 * A deterministic pseudo-random number in [0, 1) for a lock: the same lock
 * of the same style always gets the same length, width and shade, so a
 * style is one shared geometry and every character wearing it matches.
 */
export function lockNoise(seed: number, index: number, channel: number): number {
  const value: number = Math.sin(seed * 127.1 + index * 311.7 + channel * 74.7) * 43758.5453;
  return value - Math.floor(value);
}
