// castle-masonry.ts
//
// What an abandoned castle's stone looks like after its years alone, as
// pure functions of the site's seed and a layout tile: which block each
// course of wall is (mostly stone bricks, patched with cobblestone, the
// lower courses furred with moss, and split by frost and siege where the
// walls took the worst of it — in patches running along a wall and up it,
// not brick by brick), how far each stretch of wall has crumbled (in
// patches too, so whole runs of battlements are gone and towers stand
// broken-topped), and where the paving has lifted.

import type { BlockType } from "@/Blocks/BlockType";
import { hashLatticePoint, valueNoise2d } from "@/Terrain/ChunkTerrainGenerator/noise";

const MASONRY_SALT = 0x3a50_b41c as const satisfies number;
const CRACK_SALT = 0x6c4a_c3d5 as const satisfies number;
const RUIN_SALT = 0x2e1c_ac4b as const satisfies number;
const PAVING_SALT = 0x9a7e_d1ce as const satisfies number;

/** How many tiles across a patch of crumbling runs. */
export const CASTLE_RUIN_PATCH_TILES = 4 as const satisfies number;
/** The most courses a wall has lost off its top. */
export const CASTLE_RUIN_MAX_DECAY = 3 as const satisfies number;
/** How many tiles (along a wall, or courses up it) a patch of cracked bricks spans. */
export const CASTLE_CRACK_PATCH_TILES = 4 as const satisfies number;
/** How often a tuft of tall grass, and a flower, grows in the courtyard. */
export const CASTLE_COURTYARD_GRASS_CHANCE = 0.12 as const satisfies number;
export const CASTLE_COURTYARD_FLOWER_CHANCE = 0.03 as const satisfies number;

/**
 * The cubes a castle's walls, plinth and paving are laid in — every one
 * opaque, so one buried among the others is left out (`castle-blocks.ts`).
 */
export const CASTLE_MASONRY_CUBES: ReadonlySet<BlockType> = new Set<BlockType>([
  "STONE_BRICKS",
  "COBBLESTONE",
  "MOSSY_STONE_BRICKS",
  "CRACKED_STONE_BRICKS",
  "CHISELED_STONE_BRICKS",
  "ARROW_SLIT",
]);

/** Whether a block is one of a castle's masonry cubes. */
export function isCastleMasonry(block_type: BlockType | undefined): boolean {
  return block_type !== undefined && CASTLE_MASONRY_CUBES.has(block_type);
}

/** How likely a course is to be mossy: the damp lower courses most. */
function mossChance(course: number): number {
  return course <= 1 ? 0.3 : course <= 3 ? 0.14 : 0.05;
}

/**
 * How likely a course of wall on a tile is to be cracked: hardly at all in
 * sound stretches, up to about a third of the bricks where a patch of the
 * wall took a battering. A wall's face runs along a column or a row, so the
 * patch noise runs along `col + row` and up the courses.
 */
function crackChance(seed: number, col: number, row: number, course: number): number {
  const damage: number = valueNoise2d((seed + CRACK_SALT) >>> 0, col + row, course, CASTLE_CRACK_PATCH_TILES);
  return 0.02 + Math.max(0, damage - 0.5) * 0.7;
}

/**
 * The block a course of wall is built of: `course` counts up from the
 * floor (0 is the plinth course the wall stands in).
 */
export function castleMasonryAt(seed: number, col: number, row: number, course: number): BlockType {
  const roll: number = hashLatticePoint((seed + MASONRY_SALT + course * 0x9e37) >>> 0, col, row);
  const moss: number = mossChance(course);
  if (roll < moss) {
    return "MOSSY_STONE_BRICKS";
  }
  if (roll < moss + 0.12) {
    return "COBBLESTONE";
  }
  const crack: number = hashLatticePoint((seed + CRACK_SALT + course * 0x7f4b) >>> 0, col, row);
  return crack < crackChance(seed, col, row, course) ? "CRACKED_STONE_BRICKS" : "STONE_BRICKS";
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
