// campfire-lights.ts
//
// The campfires near a viewer and their light: the campfire's numbers in
// the scene's glowing-block lights (block-lights.ts lights campfires and
// lanterns alike), and the nearest campfires for whatever follows the
// fires themselves — the crackle in the soundscape, the smoke over them.
// Pure, so the choice is unit-testable.

import {
  blockCellCenter,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";

/** At most this many campfires cast light at once. */
export const MAX_CAMPFIRE_LIGHTS = 6 as const satisfies number;

/** Where a campfire's light hangs: a little above the flames' base. */
export const CAMPFIRE_LIGHT_HEIGHT = 0.6 as const satisfies number;

/** The light's reach and brightness, and how much it flickers. */
export const CAMPFIRE_LIGHT_DISTANCE = 14 as const satisfies number;
export const CAMPFIRE_LIGHT_INTENSITY = 10 as const satisfies number;
export const CAMPFIRE_LIGHT_FLICKER = 0.18 as const satisfies number;

export interface ICampfireLightPlacement {
  /** The campfire's cell key, stable across renders. */
  key: string;
  /** World position of the light. */
  position: [number, number, number];
}

/** World position of the light over a campfire block. */
export function campfireLightPosition(
  block: WorldBlockDefinition,
): [number, number, number] {
  const [x, y, z] = block.position;
  return [
    blockCellCenter(x),
    y + CAMPFIRE_LIGHT_HEIGHT,
    blockCellCenter(z),
  ];
}

/**
 * The campfires that get a light: the `limit` nearest to `viewer`, nearest
 * first, so the fires you are standing among are always the ones lit.
 */
export function selectCampfireLights(
  blocks: Iterable<WorldBlockDefinition>,
  viewer: readonly [number, number, number],
  limit: number = MAX_CAMPFIRE_LIGHTS,
): ICampfireLightPlacement[] {
  const candidates: { placement: ICampfireLightPlacement; distance: number }[] = [];
  for (const block of blocks) {
    if (block.block_type !== "CAMPFIRE") {
      continue;
    }
    const position = campfireLightPosition(block);
    candidates.push({
      placement: { key: block.position.join(","), position },
      distance: Math.hypot(
        position[0] - viewer[0],
        position[1] - viewer[1],
        position[2] - viewer[2],
      ),
    });
  }
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.slice(0, Math.max(0, limit)).map((c) => c.placement);
}

/** The campfires of the loaded chunks, each chunk filtered once. */
const campfiresOf = createPerChunkBlockFilter((block) => block.block_type === "CAMPFIRE");

/** {@link selectCampfireLights} over the loaded chunks. */
export function selectLoadedCampfireLights(
  block_chunks: TBlockChunks,
  viewer: readonly [number, number, number],
  limit: number = MAX_CAMPFIRE_LIGHTS,
): ICampfireLightPlacement[] {
  return selectCampfireLights(campfiresOf(block_chunks), viewer, limit);
}

/**
 * A flame's flicker: a couple of incommensurate sine waves on the light's
 * intensity, phased per fire by its key so neighbouring fires never pulse
 * in step.
 */
export function campfireFlickerIntensity(
  timeSeconds: number,
  phase: number,
  base: number = CAMPFIRE_LIGHT_INTENSITY,
  flicker: number = CAMPFIRE_LIGHT_FLICKER,
): number {
  const wobble =
    Math.sin(timeSeconds * 9.3 + phase) * 0.6 +
    Math.sin(timeSeconds * 23.7 + phase * 1.7) * 0.4;
  return base * (1 + wobble * flicker);
}
