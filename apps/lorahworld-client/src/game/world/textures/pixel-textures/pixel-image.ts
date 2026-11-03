// pixel-image.ts
//
// The pixel image every procedural texture and sprite is rendered into, the
// pixel density they share, and the little colour helpers the recipes'
// layers blend with. Pure: no DOM, no three.js.

/** Texels per world unit — the pixel-art density every texture shares. */
export const PIXELS_PER_WORLD_UNIT = 16 as const satisfies number;

/**
 * World units one terrain texture spans before repeating: large enough that
 * the tiling is not obvious across a chunk — the ground's scattered motifs
 * (a meadow flower, a pebble) would line up in rows on a shorter repeat —
 * small enough to stay a tiny texture. Block faces span exactly one unit
 * (see {@link BLOCK_FACE_TEXTURE_SIZE}).
 */
export const TERRAIN_TEXTURE_WORLD_SPAN = 8 as const satisfies number;
export const TERRAIN_TEXTURE_SIZE =
  TERRAIN_TEXTURE_WORLD_SPAN * PIXELS_PER_WORLD_UNIT;
export const BLOCK_FACE_TEXTURE_SIZE = PIXELS_PER_WORLD_UNIT;
/** Cross-plane sprites (grass tufts, flowers) are one block face in size. */
export const BLOCK_SPRITE_TEXTURE_SIZE = PIXELS_PER_WORLD_UNIT;

export type RGB = readonly [r: number, g: number, b: number];
export type RGBA = readonly [r: number, g: number, b: number, a: number];

export interface IPixelImage {
  readonly width: number;
  readonly height: number;
  /** Row-major RGBA, top row first (the order canvases and PNGs use). */
  readonly data: Uint8ClampedArray;
}

export function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** `a` blended `t` of the way towards `b`. */
export function mix(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** A colour brightened (or darkened, below 1) by `factor`. */
export function scale(color: RGB, factor: number): RGB {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

/** Wraps a pixel coordinate into `[0, size)`, so layers tile at the edge. */
export function wrapPixel(value: number, size: number): number {
  return ((value % size) + size) % size;
}
