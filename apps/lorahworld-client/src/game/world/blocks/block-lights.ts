// block-lights.ts
//
// Which glowing blocks get a real light, and what light: the blocks that
// give off light are data (`BLOCK_LIGHT_PROFILES`) — a campfire's big,
// flickering orange blaze (its numbers are campfire-lights.ts's, which the
// ambience also reads to know where the fires crackle), a lantern's
// small, steady gold and a cluster of candles' softer flicker. Point lights are not free, so rather than one per
// glowing block in the loaded chunks the scene lights only the nearest few
// to the viewer. Pure, so the choice is unit-testable.

import {
  blockCellCenter,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";
import { CAMPFIRE_FLAME_COLOR } from "./block-colors";
import {
  campfireFlickerIntensity,
  CAMPFIRE_LIGHT_DISTANCE,
  CAMPFIRE_LIGHT_FLICKER,
  CAMPFIRE_LIGHT_HEIGHT,
  CAMPFIRE_LIGHT_INTENSITY,
} from "./campfire-lights";
import { LANTERN_GLASS_CENTER_Y, LANTERN_GLOW_COLOR } from "./cottage-block-appearance";
import { CANDLES_LIGHT_HEIGHT, CANDLE_GLOW_COLOR } from "./cottage-decor/candles-geometry";

/** The light a glowing block gives off. */
export interface IBlockLightProfile {
  /** How high above the cell floor the light hangs. */
  readonly height: number;
  /** The light's colour (sRGB hex). */
  readonly color: string;
  /** How far it reaches, and how bright it burns. */
  readonly distance: number;
  readonly intensity: number;
  /** How much it flickers, as a share of its brightness. */
  readonly flicker: number;
}

/** The blocks that give off light, and what light. */
export const BLOCK_LIGHT_PROFILES: Partial<Record<BlockType, IBlockLightProfile>> = {
  CAMPFIRE: {
    height: CAMPFIRE_LIGHT_HEIGHT,
    color: CAMPFIRE_FLAME_COLOR,
    distance: CAMPFIRE_LIGHT_DISTANCE,
    intensity: CAMPFIRE_LIGHT_INTENSITY,
    flicker: CAMPFIRE_LIGHT_FLICKER,
  },
  // A flame behind glass: smaller and steadier than a campfire, a cosy
  // pool of gold round a doorway or along a path
  LANTERN: {
    height: LANTERN_GLASS_CENTER_Y + 0.15,
    color: LANTERN_GLOW_COLOR,
    distance: 10,
    intensity: 6,
    flicker: 0.04,
  },
  // Three small open flames: a softer, shorter-reaching gold than a
  // lantern's, flickering more without the glass round them
  CANDLES: {
    height: CANDLES_LIGHT_HEIGHT,
    color: CANDLE_GLOW_COLOR,
    distance: 7,
    intensity: 3.5,
    flicker: 0.12,
  },
};

/** The light a block type gives off, or null for one that gives none. */
export function getBlockLightProfile(block_type: BlockType): IBlockLightProfile | null {
  return BLOCK_LIGHT_PROFILES[block_type] ?? null;
}

/** At most this many glowing blocks cast light at once. */
export const MAX_BLOCK_LIGHTS = 8 as const satisfies number;

export interface IBlockLightPlacement {
  /** The block's cell key, stable across renders. */
  key: string;
  /** World position of the light. */
  position: [number, number, number];
  /** What light it gives. */
  profile: IBlockLightProfile;
}

/** World position of the light over a glowing block. */
export function blockLightPosition(
  block: WorldBlockDefinition,
  profile: IBlockLightProfile,
): [number, number, number] {
  const [x, y, z] = block.position;
  return [blockCellCenter(x), y + profile.height, blockCellCenter(z)];
}

/**
 * The glowing blocks that get a light: the `limit` nearest to `viewer`,
 * nearest first, so the fires and lanterns you are standing among are
 * always the ones lit.
 */
export function selectBlockLights(
  blocks: Iterable<WorldBlockDefinition>,
  viewer: readonly [number, number, number],
  limit: number = MAX_BLOCK_LIGHTS,
): IBlockLightPlacement[] {
  const candidates: { placement: IBlockLightPlacement; distance: number }[] = [];
  for (const block of blocks) {
    const profile: IBlockLightProfile | null = getBlockLightProfile(block.block_type);
    if (!profile) {
      continue;
    }
    const position = blockLightPosition(block, profile);
    candidates.push({
      placement: { key: block.position.join(","), position, profile },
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

/** The glowing blocks of the loaded chunks, each chunk filtered once. */
const glowingBlocksOf = createPerChunkBlockFilter(
  (block) => getBlockLightProfile(block.block_type) !== null,
);

/** {@link selectBlockLights} over the loaded chunks. */
export function selectLoadedBlockLights(
  block_chunks: TBlockChunks,
  viewer: readonly [number, number, number],
  limit: number = MAX_BLOCK_LIGHTS,
): IBlockLightPlacement[] {
  return selectBlockLights(glowingBlocksOf(block_chunks), viewer, limit);
}

/** A glowing block's light this instant: its intensity, flickering by its profile. */
export function blockLightIntensity(
  timeSeconds: number,
  phase: number,
  profile: IBlockLightProfile,
): number {
  return campfireFlickerIntensity(timeSeconds, phase, profile.intensity, profile.flicker);
}
