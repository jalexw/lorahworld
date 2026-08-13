// Block.ts
//
// The voxel block grid. Blocks are unit cubes snapped to the world-aligned
// integer lattice: the cell (x, y, z) occupies the axis-aligned box
// [x, x+1) x [y, y+1) x [z, z+1) in world units. The lattice is independent
// of the terrain surface, so blocks placed along sloped terrain sit on the
// same global grid (partially embedded in the slope where it rises through
// their cell) — terrain stays flexible and sloped, blocks stay gridded.

import type { z as zod } from "zod";
import type { ChunkId } from "@/ChunkCoordinates";
import { isValidBlockType, BLOCK_TYPES, type BlockType } from "./BlockType";

/** Blocks are unit cubes on the integer world lattice. */
export const BLOCK_SIZE = 1 as const satisfies number;

/**
 * Vertical bounds of the block lattice. Terrain tops out well inside this
 * range, so the bounds exist to reject absurd requests (and bound what a
 * malicious client can persist), not to constrain honest building.
 */
export const MIN_BLOCK_Y = -64 as const satisfies number;
export const MAX_BLOCK_Y = 320 as const satisfies number;

/**
 * How far away (world units, from the player's position to the cell center)
 * a player may place or break a block. Matches the feel of the melee /
 * spell-aim ranges: close enough that you build around yourself, not across
 * the map.
 */
export const BLOCK_INTERACTION_REACH = 7 as const satisfies number;

/**
 * Vertical extent of a player body used when refusing to place a block into
 * the space a player is standing in.
 */
export const PLAYER_BODY_HEIGHT = 1.8 as const satisfies number;

/** Integer lattice cell a block occupies. */
export type BlockCellPosition = [x: number, y: number, z: number];

/** Canonical state/wire key of a block cell: `"x,y,z"` of its lattice cell. */
export type BlockCellKey = `${number},${number},${number}`;

export function blockCellKey(x: number, y: number, z: number): BlockCellKey {
  if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) {
    throw new TypeError("Expected block cell coordinates to be integers!");
  }
  return `${x},${y},${z}`;
}

export function parseBlockCellKey(key: BlockCellKey): BlockCellPosition {
  const parts = key.split(",");
  if (parts.length !== 3) {
    throw new TypeError(`Invalid block cell key: '${key}'`);
  }
  const cell = parts.map((part) => Number(part)) as BlockCellPosition;
  if (cell.some((coordinate) => !Number.isInteger(coordinate))) {
    throw new TypeError(`Invalid block cell key: '${key}'`);
  }
  return cell;
}

/** The lattice cell containing an arbitrary world-space point. */
export function blockCellContaining(
  x: number,
  y: number,
  z: number,
): BlockCellPosition {
  return [Math.floor(x), Math.floor(y), Math.floor(z)];
}

/**
 * The chunk a block cell belongs to (chunk y maps to world z, exactly like
 * ChunkCoordinates). Blocks are grouped per chunk for streaming and
 * persistence.
 */
export function blockCellChunkId(
  x: number,
  z: number,
  chunk_size: number,
): ChunkId {
  return `(${Math.floor(x / chunk_size)},${Math.floor(z / chunk_size)})`;
}

export function createBlockCellPositionSchema(z: typeof zod) {
  return z.tuple([z.number().int(), z.number().int(), z.number().int()]);
}

/**
 * One voxel block in the world. Keyed in state by its cell (see
 * {@link blockCellKey}) rather than a uuid — a cell can hold at most one
 * block, so the cell IS the identity.
 */
export function createWorldBlockDefinitionSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("block"),
      block_type: z.enum(BLOCK_TYPES),
      position: createBlockCellPositionSchema(z),
    })
    .required({
      type: true,
      block_type: true,
      position: true,
    })
    .strict();
}

export type WorldBlockDefinition = zod.infer<
  ReturnType<typeof createWorldBlockDefinitionSchema>
>;

export function createWorldBlock(
  block_type: BlockType,
  position: BlockCellPosition,
): WorldBlockDefinition {
  if (!isValidBlockType(block_type)) {
    throw new TypeError(`Invalid block type: '${block_type}'`);
  }
  const [x, y, z] = position;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) {
    throw new TypeError("Expected block cell coordinates to be integers!");
  }
  return { type: "block", block_type, position: [x, y, z] };
}

export function isBlockYInWorldBounds(y: number): boolean {
  return Number.isInteger(y) && y >= MIN_BLOCK_Y && y <= MAX_BLOCK_Y;
}
