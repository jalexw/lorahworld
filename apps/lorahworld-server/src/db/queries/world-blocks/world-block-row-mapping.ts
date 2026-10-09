// world-block-row-mapping.ts
//
// Shared mapping between a `world_blocks` row and the block definition the
// game state works with. Writes (placements, updates, generated chunks) all
// store a block's per-block columns through `worldBlockRowColumns`; the load
// rebuilds a block from its row through `worldBlockFromRow`, which drops
// anything that does not belong (a stray value on the wrong block type, an
// unknown facing, contents that fail the item schema) with a warning rather
// than taking the world down.

import { z } from "zod";
import {
  createWorldBlock,
  getBlockContainerCapacity,
  getBlockGrowthStageCount,
  getWorldBlockContents,
  getWorldBlockFacing,
  isBlockFacing,
  isOrientableBlockType,
  isValidBlockType,
  type BlockFacing,
  type BlockType,
  type ICreateWorldBlockOpts,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  createInventoryItemSchema,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";
import type { ILogger } from "@lorahworld/common/ILogger";

const containerContentsSchema = createInventoryItemSchema(z).nullable().array();

/** The per-block columns of a `world_blocks` row, as written. */
export interface IWorldBlockRowColumns {
  portal_destination: string | null;
  growth_stage: number | null;
  facing: BlockFacing | null;
  /** The container's slots as a JSON document, null for a non-container. */
  contents: string | null;
}

/** The columns a load selects (see `WORLD_BLOCK_ROW_COLUMNS`). */
export interface ISelectedWorldBlockRow {
  x: number;
  y: number;
  z: number;
  block_type: string;
  portal_destination: string | null;
  growth_stage: number | null;
  facing: string | null;
  /** jsonb: parsed by node-postgres, but a raw JSON string is accepted too. */
  contents: unknown;
}

export const WORLD_BLOCK_ROW_COLUMNS = [
  "x",
  "y",
  "z",
  "block_type",
  "portal_destination",
  "growth_stage",
  "facing",
  "contents",
] as const;

/** What a block stores beside its cell and type. */
export function worldBlockRowColumns(block: WorldBlockDefinition): IWorldBlockRowColumns {
  const contents: (IInventoryItem | null)[] | null = getWorldBlockContents(block);
  return {
    portal_destination: block.portal_destination ?? null,
    growth_stage: block.growth_stage ?? null,
    facing: getWorldBlockFacing(block),
    contents: contents ? JSON.stringify(contents) : null,
  };
}

/**
 * Rebuild a block from its row, or null (with a warning) for a row whose
 * block type no longer exists. Only PORTAL rows keep a destination, growing
 * blocks a stage, orientable blocks a facing and containers their contents;
 * a stray value on any other type is dropped. A growing block saved without
 * a stage starts at the first; an orientable block without a valid facing
 * faces south; a container whose contents are missing or corrupt is empty.
 */
export function worldBlockFromRow(
  row: ISelectedWorldBlockRow,
  world_id: string,
  logger?: ILogger,
): WorldBlockDefinition | null {
  const where = `block row at (${row.x},${row.y},${row.z}) for world '${world_id}'`;
  if (!isValidBlockType(row.block_type)) {
    logger?.warn(`Skipping ${where}: unknown block type '${row.block_type}'`);
    return null;
  }
  const block_type: BlockType = row.block_type;
  const opts: ICreateWorldBlockOpts = {};
  if (block_type === "PORTAL" && row.portal_destination !== null) {
    opts.portal_destination = row.portal_destination;
  }
  if (getBlockGrowthStageCount(block_type) !== null) {
    opts.growth_stage = Math.max(0, row.growth_stage ?? 0);
  }
  if (isOrientableBlockType(block_type) && row.facing !== null) {
    if (isBlockFacing(row.facing)) {
      opts.facing = row.facing;
    } else {
      logger?.warn(`Ignoring the facing of ${where}: unknown facing '${row.facing}'`);
    }
  }
  const capacity: number | null = getBlockContainerCapacity(block_type);
  if (capacity !== null) {
    const contents = parseContainerContents(row.contents, capacity, (problem) =>
      logger?.warn(`Emptying the ${block_type} of ${where}: ${problem}`),
    );
    if (contents) {
      opts.contents = contents;
    }
  }
  return createWorldBlock(block_type, [row.x, row.y, row.z], opts);
}

/**
 * A container's stored slots, validated: null (nothing stored, or corrupt —
 * reported through `onCorrupt`) for an empty container. A list shorter than
 * the capacity is padded by `createWorldBlock`; a longer one is corrupt.
 */
export function parseContainerContents(
  value: unknown,
  capacity: number,
  onCorrupt: (problem: string) => void,
): (IInventoryItem | null)[] | null {
  if (value === null || value === undefined) {
    return null;
  }
  let document: unknown = value;
  if (typeof value === "string") {
    try {
      document = JSON.parse(value);
    } catch {
      onCorrupt("its contents are not JSON");
      return null;
    }
  }
  const parsed = containerContentsSchema.safeParse(document);
  if (!parsed.success) {
    onCorrupt(`its contents are invalid (${parsed.error.issues[0]?.message ?? "unknown"})`);
    return null;
  }
  if (parsed.data.length > capacity) {
    onCorrupt(`it holds ${parsed.data.length} slots, more than its ${capacity}`);
    return null;
  }
  return parsed.data as (IInventoryItem | null)[];
}
