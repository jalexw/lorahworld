// castle-masonry.ts
//
// What an abandoned castle's stone looks like after its years alone, as
// pure functions of the site's seed and a layout tile: which block each
// course of wall is (mostly stone bricks, patched with cobblestone, the
// lower courses furred with moss), how far each stretch of wall has
// crumbled (in patches, not tile by tile, so whole runs of battlements are
// gone and towers stand broken-topped), and where the paving has lifted.

import type { BlockType } from "@/Blocks/BlockType";
import { hashLatticePoint, valueNoise2d } from "@/Terrain/ChunkTerrainGenerator/noise";

const MASONRY_SALT = 0x3a50_b41c as const satisfies number;
const RUIN_SALT = 0x2e1c_ac4b as const satisfies number;
const PAVING_SALT = 0x9a7e_d1ce as const satisfies number;

/** How many tiles across a patch of crumbling runs. */
export const CASTLE_RUIN_PATCH_TILES = 4 as const satisfies number;
/** The most courses a wall has lost off its top. */
export const CASTLE_RUIN_MAX_DECAY = 3 as const satisfies number;
/** How often a tuft of tall grass, and a flower, grows in the courtyard. */
export const CASTLE_COURTYARD_GRASS_CHANCE = 0.12 as const satisfies number;
export const CASTLE_COURTYARD_FLOWER_CHANCE = 0.03 as const satisfies number;

/**
 * The block a course of wall is built of: `course` counts up from the
 * floor (0 is the plinth course the wall stands in).
 */
export function castleMasonryAt(seed: number, col: number, row: number, course: number): BlockType {
  const roll: number = hashLatticePoint((seed + MASONRY_SALT + course * 0x9e37) >>> 0, col, row);
  const moss: number = course <= 1 ? 0.24 : course <= 3 ? 0.12 : 0.05;
  if (roll < moss) {
    return "MOSSY_STONE";
  }
  return roll < moss + 0.14 ? "COBBLESTONE" : "STONE_BRICKS";
}

/** How many courses the wall on a tile has lost off its top (0 to CASTLE_RUIN_MAX_DECAY). */
export function castleRuinDecay(seed: number, col: number, row: number): number {
  const patch: number = valueNoise2d((seed + RUIN_SALT) >>> 0, col, row, CASTLE_RUIN_PATCH_TILES);
  const grain: number = hashLatticePoint((seed + RUIN_SALT + 1) >>> 0, col, row);
  const wear: number = patch * 0.8 + grain * 0.2;
  return Math.max(0, Math.min(CASTLE_RUIN_MAX_DECAY, Math.floor((wear - 0.5) * 9)));
}

/** A roll in [0, 1) for a tile's floor (what it is paved with, what grows there). */
export function castlePavingRoll(seed: number, col: number, row: number, salt: number = 0): number {
  return hashLatticePoint((seed + PAVING_SALT + salt) >>> 0, col, row);
}
