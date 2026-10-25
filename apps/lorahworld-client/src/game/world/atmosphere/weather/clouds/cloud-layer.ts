// cloud-layer.ts
//
// Where the clouds are: one flat layer of blocky cells high over the world —
// each cell of the cloud field (`textures/cloud-cells.ts`) a box
// `CLOUD_CELL_SIZE` across and `CLOUD_THICKNESS` deep, its underside at
// `CLOUD_BASE_HEIGHT` — drifting with the wind (`cloud-drift.ts`). The sky
// shader draws the boxes the camera looks at (`cloud-material.ts`) and the
// terrain shades the ground under them (`world/terrain/terrain-weather-shading.ts`),
// so the shadows slide along under the clouds that cast them.
//
// The field tiles every `CLOUD_FIELD_SPAN` world units, so every position
// handed to a shader is first wrapped into one tile here, in double
// precision — a world clock months old would otherwise put the drift far
// beyond what a shader's floats can place to the pixel.

import { CLOUD_FIELD_SIZE } from "@/game/world/textures/cloud-cells";

/** Width of one cloud cell, in world units. */
export const CLOUD_CELL_SIZE = 12 as const satisfies number;

/** Height of the clouds' undersides above sea level, in world units. */
export const CLOUD_BASE_HEIGHT = 60 as const satisfies number;

/** How deep each cloud cell is, in world units. */
export const CLOUD_THICKNESS = 4 as const satisfies number;

/** The distance after which the cloud field repeats, in world units. */
export const CLOUD_FIELD_SPAN: number = CLOUD_CELL_SIZE * CLOUD_FIELD_SIZE;

/**
 * Along a line of sight, clouds start fading into the horizon this far away
 * and are gone by the second distance (world units).
 */
export const CLOUD_FADE_START = 280 as const satisfies number;
export const CLOUD_FADE_END = 900 as const satisfies number;

/** Below this cover not one cell of the field is clouded. */
export const MIN_CLOUD_COVER: number = 1 / 256;

/**
 * The rank threshold (in the shader's 0..1 reading of the rank byte) under
 * which a cell is clouded at a cover in [0, 1]: a byte b is clouded when
 * b < cover · 256, i.e. b / 255 < cover · 256 / 255 — so a cover of 1 clouds
 * every cell, the top-ranked one (255) included.
 */
export function cloudCoverThreshold(cover: number): number {
  const clamped: number = Math.min(1, Math.max(0, Number.isFinite(cover) ? cover : 0));
  return (clamped * 256) / 255;
}

/** A world-space distance wrapped into one tile of the field, in [0, CLOUD_FIELD_SPAN). */
export function wrapToCloudField(value: number): number {
  const wrapped: number = value % CLOUD_FIELD_SPAN;
  return wrapped < 0 ? wrapped + CLOUD_FIELD_SPAN : wrapped;
}
