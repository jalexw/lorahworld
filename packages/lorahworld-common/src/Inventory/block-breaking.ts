// block-breaking.ts
//
// How long breaking a block takes. A block's hardness is the seconds a bare
// hand needs; the item held while mining can shorten that through its
// `mining_speed` — a multiplier per block material, so an axe chops wood
// faster without touching stone. Both sides of the wire use these: the
// server ticks the break to completion, the client paces its crack overlay
// to the same duration.

import type { BlockMaterial, BlockType } from "@/Blocks/BlockType";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import type { ItemTypeId } from "./ItemTypeId";
import { getItemTypeDefinition } from "./item-type-registry";

/** Mining speed multipliers per block material (absent = 1, a bare hand). */
export type MiningSpeedTable = Partial<Readonly<Record<BlockMaterial, number>>>;

/**
 * How many times faster than a bare hand this item breaks blocks of the
 * given material. 1 for an empty hand, an item without mining speeds, or a
 * material the item does not list.
 */
export function getMiningSpeedMultiplier(
  item_type_id: ItemTypeId | null | undefined,
  material: BlockMaterial,
): number {
  if (!item_type_id) {
    return 1;
  }
  const multiplier: number | undefined =
    getItemTypeDefinition(item_type_id).mining_speed?.[material];
  if (multiplier === undefined) {
    return 1;
  }
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    throw new RangeError(
      `Mining speed of '${item_type_id}' on ${material} must be a positive number`,
    );
  }
  return multiplier;
}

/**
 * Seconds of continuous mining needed to break a block of this type while
 * holding the given item (null for a bare hand). 0 means it breaks the
 * instant mining starts.
 */
export function getBlockBreakSeconds(
  block_type: BlockType,
  item_type_id: ItemTypeId | null | undefined,
): number {
  const definition = getBlockTypeDefinition(block_type);
  if (definition.hardness <= 0) {
    return 0;
  }
  return (
    definition.hardness /
    getMiningSpeedMultiplier(item_type_id, definition.material)
  );
}

/**
 * The break time in whole server ticks: the number of ticks of mining the
 * server banks before the block gives way (0 = the tick mining starts).
 * Rounded up so a fast tool never breaks a block faster than the client
 * expected from the seconds.
 */
export function getBlockBreakTicks(
  block_type: BlockType,
  item_type_id: ItemTypeId | null | undefined,
  tickrate: number,
): number {
  if (!Number.isFinite(tickrate) || tickrate <= 0) {
    throw new RangeError("'tickrate' must be a positive number");
  }
  const seconds: number = getBlockBreakSeconds(block_type, item_type_id);
  if (seconds <= 0) {
    return 0;
  }
  return Math.max(0, Math.ceil(seconds * tickrate - 1e-9));
}
