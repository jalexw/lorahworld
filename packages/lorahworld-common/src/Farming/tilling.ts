// tilling.ts
//
// Where a hoe can till and where seeds can be sown — the rules the server
// resolves `tillSoil` / `plantSeed` with and the client mirrors to target
// the right cell. Pure, over injected lookups.
//
// The world's ground is terrain, not blocks, so tilled soil is a thin
// block lying on the ground in the cell resting on it: a hoe tills a cell
// whose floor is a level patch of grass or dirt terrain, or the top of a
// dirt block. A grass tuft, flower or other decoration standing in the
// cell is cleared (and dropped, like a break) to make room.

import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { isFarmBlockType } from "@/Blocks/farm-block-types";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { TerrainType } from "@/Terrain/Terrain";
import type { TBlockTypeLookup, ITerrainSurfaceSample } from "./farm-surroundings";
import { getFarmBlockDefinition } from "./farm-registry";

/** The block a hoe turns the ground into. */
export const TILLED_SOIL_BLOCK_TYPE = "TILLED_SOIL" as const satisfies BlockType;

/** Terrain a hoe can till: grassland (the autumn forests' leaf-strewn grass too) and bare earth. */
export const TILLABLE_TERRAIN_TYPES = [
  "GRASS",
  "DIRT",
  "DRY_GRASS",
  "AUTUMN_GRASS",
] as const satisfies readonly TerrainType[];

/** Blocks whose top a hoe can till. */
export const TILLABLE_BLOCK_TYPES = ["DIRT"] as const satisfies readonly BlockType[];

export function isTillableTerrainType(terrain_type: TerrainType): boolean {
  return (TILLABLE_TERRAIN_TYPES as readonly string[]).includes(terrain_type);
}

export function isTillableBlockType(block_type: BlockType): boolean {
  return (TILLABLE_BLOCK_TYPES as readonly string[]).includes(block_type);
}

/**
 * Whether tilling clears a block standing in the cell: the decorations you
 * brush aside (non-solid, broken at a touch) — never a farming block.
 */
export function isClearedByTilling(block_type: BlockType): boolean {
  const definition = getBlockTypeDefinition(block_type);
  return !definition.solid && definition.hardness === 0 && !isFarmBlockType(block_type);
}

export interface ITillingLookups {
  blockTypeAt: TBlockTypeLookup;
  /** The terrain surface under a world point (x, z), or null. */
  terrainSurfaceAt: (x: number, z: number) => ITerrainSurfaceSample | null;
}

export type TTillCheck =
  | {
      ok: true;
      /** The decoration tilling clears out of the cell, if any. */
      clears: BlockType | null;
    }
  | {
      ok: false;
      reason: "occupied" | "not_tillable_block" | "not_tillable_ground";
    };

/**
 * Whether a hoe can till the cell: it is empty (or holds a decoration to
 * clear) and rests on tillable ground — the top of a dirt block, or where
 * no block is beneath, tillable terrain level enough for the cell to rest
 * on (flat ground at the cell's floor, or a gentle, dry column of smooth
 * ground whose lowest point lies in the cell).
 */
export function checkTillCell(cell: BlockCellPosition, lookups: ITillingLookups): TTillCheck {
  const [x, y, z] = cell;
  const standing: BlockType | undefined = lookups.blockTypeAt(x, y, z);
  if (standing !== undefined && !isClearedByTilling(standing)) {
    return { ok: false, reason: "occupied" };
  }
  const clears: BlockType | null = standing ?? null;
  const beneath: BlockType | undefined = lookups.blockTypeAt(x, y - 1, z);
  if (beneath !== undefined) {
    return getBlockTypeDefinition(beneath).solid && isTillableBlockType(beneath)
      ? { ok: true, clears }
      : { ok: false, reason: "not_tillable_block" };
  }
  const surface = lookups.terrainSurfaceAt(x + 0.5, z + 0.5);
  if (
    !surface ||
    surface.rest_cell_y !== y ||
    !isTillableTerrainType(surface.terrain_type)
  ) {
    return { ok: false, reason: "not_tillable_ground" };
  }
  return { ok: true, clears };
}

/**
 * Whether a block type rests on the ground beneath it and cannot stand
 * without it: tilled soil, and every crop sown on soil. Breaking the dirt
 * block under one breaks it too.
 */
export function isGroundedFarmBlockType(block_type: BlockType): boolean {
  return (
    block_type === TILLED_SOIL_BLOCK_TYPE ||
    getFarmBlockDefinition(block_type)?.soil_block !== undefined
  );
}

/**
 * Whether seeds of `crop_soil` (the crop's `soil_block`) can be sown in
 * the cell: it holds that soil and nothing else.
 */
export function canSowInCell(
  cell: BlockCellPosition,
  crop_soil: BlockType,
  blockTypeAt: TBlockTypeLookup,
): boolean {
  return blockTypeAt(cell[0], cell[1], cell[2]) === crop_soil;
}
