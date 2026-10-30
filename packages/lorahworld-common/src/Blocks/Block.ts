// Block.ts
//
// The voxel block grid. Blocks are cubes of BLOCK_SIZE world units snapped
// to a world-aligned lattice indexed by integers: the cell (x, y, z)
// occupies the axis-aligned box [x*B, (x+1)*B) on each axis (B =
// BLOCK_SIZE). The lattice is independent of the terrain surface, so blocks
// placed along sloped terrain sit on the same global grid (partially
// embedded in the slope where it rises through their cell) — terrain stays
// flexible and sloped, blocks stay gridded. Cell indices are what travels
// over the wire and into the database; only rendering and collision convert
// them to world units, through the helpers below.

import type { z as zod } from "zod";
import type { ChunkId } from "@/ChunkCoordinates";
import { createWorldIdSchema, type WorldId } from "@/WorldDefinition";
import {
  isValidBlockType,
  getBlockGrowthStageCount,
  getBlockContainerCapacity,
  isOrientableBlockType,
  isPortalBlockType,
  BLOCK_TYPES,
  type BlockType,
} from "./BlockType";
import {
  createBlockFacingSchema,
  DEFAULT_BLOCK_FACING,
  isBlockFacing,
  type BlockFacing,
} from "./block-facing";
import { createInventoryItemSchema } from "@/Inventory/InventoryItemSchema";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";

/**
 * Edge length of a block in world units — the pitch of the lattice. One
 * block per world unit is the deliberate convention: cell indices double as
 * world coordinates, and the lattice lines up exactly with the terrain
 * height step and chunk borders. Cell↔world conversions still go through
 * the helpers below rather than assuming the pitch inline.
 */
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

// The space a player's body fills (for refusing to place a block into it) is
// derived per player from their rig — see `block-body-overlap.ts`.

/** Integer lattice cell a block occupies. */
export type BlockCellPosition = [x: number, y: number, z: number];

/** Canonical state/wire key of a block cell: `"x,y,z"` of its lattice cell. */
export type BlockCellKey = `${number},${number},${number}`;

/** The lattice cell index containing a world-space coordinate. */
export function worldToBlockCellCoordinate(value: number): number {
  return Math.floor(value / BLOCK_SIZE);
}

/** World-space minimum corner of a cell index (one axis). */
export function blockCellMinCorner(index: number): number {
  return index * BLOCK_SIZE;
}

/** World-space center of a cell index (one axis). */
export function blockCellCenter(index: number): number {
  return (index + 0.5) * BLOCK_SIZE;
}

/**
 * The cell index a block occupies when placed on a surface at world height
 * `surface_y`: the cell containing that height, nudged upward so a surface
 * sitting exactly on a cell boundary (within float error) yields the cell
 * resting on top of it rather than a fully buried one.
 */
export function blockCellIndexAtSurface(surface_y: number): number {
  return Math.floor(surface_y / BLOCK_SIZE + 1e-6);
}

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

/**
 * Whether a block cell is close enough to a player standing at `position`
 * for them to place or break it — the distance from the player's position to
 * the cell's center, against {@link BLOCK_INTERACTION_REACH} (or a longer
 * reach given — the map editor's, see `@/MapEditor`). This is the
 * server's rule for resolving placeBlock / startBreakingBlock (re-checked every
 * tick of the break), shared so the client's
 * crosshair targeting can refuse exactly the cells the server would.
 */
export function isBlockCellWithinInteractionReach(
  position: readonly [number, number, number],
  cell: BlockCellPosition,
  reach: number = BLOCK_INTERACTION_REACH,
): boolean {
  return (
    Math.hypot(
      position[0] - blockCellCenter(cell[0]),
      position[1] - blockCellCenter(cell[1]),
      position[2] - blockCellCenter(cell[2]),
    ) <= reach
  );
}

/** The lattice cell containing an arbitrary world-space point. */
export function blockCellContaining(
  x: number,
  y: number,
  z: number,
): BlockCellPosition {
  return [
    worldToBlockCellCoordinate(x),
    worldToBlockCellCoordinate(y),
    worldToBlockCellCoordinate(z),
  ];
}

/**
 * The chunk a block cell belongs to (chunk y maps to world z, exactly like
 * ChunkCoordinates), decided by the world position of the cell's minimum
 * corner. Blocks are grouped per chunk for streaming and persistence.
 */
export function blockCellChunkId(
  x: number,
  z: number,
  chunk_size: number,
): ChunkId {
  return `(${Math.floor(blockCellMinCorner(x) / chunk_size)},${Math.floor(blockCellMinCorner(z) / chunk_size)})`;
}

export function createBlockCellPositionSchema(z: typeof zod) {
  return z.tuple([z.number().int(), z.number().int(), z.number().int()]);
}

/**
 * One voxel block in the world. Keyed in state by its cell (see
 * {@link blockCellKey}) rather than a uuid — a cell can hold at most one
 * block, so the cell IS the identity.
 *
 * A portal block (PORTAL, or a dungeon's DUNGEON_PORTAL rift) additionally
 * carries the id of the world it leads to:
 * standing in the portal's cell teleports the player there (see
 * GameState/simulation/detect-portal-contacts.ts). The destination is part
 * of the block definition — not the block type — so one registry entry
 * covers portals to every world. A portal without a destination is inert.
 *
 * A block that grows or fills over time (a crop, a bee hive: its type has
 * `growth_stages`) carries its current `growth_stage` the same way — part
 * of the block, streamed with its chunk and persisted with its row, so the
 * client can draw each stage and a restart keeps it (see `@/Farming`).
 *
 * An orientable block (a stair, a chest: its type is `orientable`) carries
 * its `facing` (see `block-facing.ts`), and a container (a chest: its type
 * has a `container_capacity`) its `contents` — a slot list exactly that
 * long, empty slots null — likewise streamed and persisted with it.
 */
export function createWorldBlockDefinitionSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("block"),
      block_type: z.enum(BLOCK_TYPES),
      position: createBlockCellPositionSchema(z),
      portal_destination: createWorldIdSchema(z)
        .optional()
        .describe(
          "Id of the world this portal leads to. Only portal blocks (PORTAL, DUNGEON_PORTAL) may carry one.",
        ),
      growth_stage: z
        .number()
        .int()
        .nonnegative()
        .optional()
        .describe(
          "How far a growing block (a crop, a bee hive) has grown, from 0. Only block types with growth stages may carry one.",
        ),
      facing: createBlockFacingSchema(z)
        .optional()
        .describe(
          "The side an orientable block's front is on (a stair's low step, a chest's latch). Only orientable block types may carry one.",
        ),
      contents: createInventoryItemSchema(z)
        .nullable()
        .array()
        .optional()
        .describe(
          "What a container block (a chest) holds: one entry per slot, empty slots null. Only container block types may carry contents, exactly as many slots as the type holds.",
        ),
    })
    .required({
      type: true,
      block_type: true,
      position: true,
    })
    .strict()
    .superRefine((block, ctx): void => {
      if (
        block.portal_destination !== undefined &&
        !isPortalBlockType(block.block_type)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["portal_destination"],
          message: "Only portal blocks (PORTAL, DUNGEON_PORTAL) may carry a portal destination.",
        });
      }
      if (block.growth_stage !== undefined) {
        const stages: number | null = getBlockGrowthStageCount(block.block_type);
        if (stages === null || block.growth_stage >= stages) {
          ctx.addIssue({
            code: "custom",
            path: ["growth_stage"],
            message:
              stages === null
                ? "Only growing block types may carry a growth stage."
                : `A ${block.block_type} block has growth stages 0 to ${stages - 1}.`,
          });
        }
      }
      if (block.facing !== undefined && !isOrientableBlockType(block.block_type)) {
        ctx.addIssue({
          code: "custom",
          path: ["facing"],
          message: "Only orientable block types may carry a facing.",
        });
      }
      if (block.contents !== undefined) {
        const capacity: number | null = getBlockContainerCapacity(block.block_type);
        if (capacity === null || block.contents.length !== capacity) {
          ctx.addIssue({
            code: "custom",
            path: ["contents"],
            message:
              capacity === null
                ? "Only container block types may carry contents."
                : `A ${block.block_type} block holds exactly ${capacity} slots.`,
          });
        }
      }
    });
}

export type WorldBlockDefinition = zod.infer<
  ReturnType<typeof createWorldBlockDefinitionSchema>
>;

export interface ICreateWorldBlockOpts {
  /** World a portal block leads to (rejected for every other block type). */
  portal_destination?: WorldId;
  /**
   * The stage a growing block starts at (default 0); rejected for block
   * types that never grow, and clamped to the type's last stage.
   */
  growth_stage?: number;
  /**
   * The side an orientable block faces (default south); rejected for
   * block types that look the same from every side.
   */
  facing?: BlockFacing;
  /**
   * What a container block holds (default: empty), one entry per slot —
   * shorter lists are padded with empty slots, longer ones rejected.
   * Rejected for block types that hold nothing.
   */
  contents?: readonly (IInventoryItem | null)[];
}

/** A container's slot list: `contents` padded to `capacity` with empty slots. */
function containerSlots(
  capacity: number,
  contents: readonly (IInventoryItem | null)[] = [],
): (IInventoryItem | null)[] {
  if (contents.length > capacity) {
    throw new TypeError(`A container of ${capacity} slots cannot hold ${contents.length}!`);
  }
  const slots: (IInventoryItem | null)[] = new Array<IInventoryItem | null>(capacity).fill(null);
  contents.forEach((item, index) => {
    slots[index] = item ? { ...item } : null;
  });
  return slots;
}

export function createWorldBlock(
  block_type: BlockType,
  position: BlockCellPosition,
  opts?: ICreateWorldBlockOpts,
): WorldBlockDefinition {
  if (!isValidBlockType(block_type)) {
    throw new TypeError(`Invalid block type: '${block_type}'`);
  }
  const [x, y, z] = position;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) {
    throw new TypeError("Expected block cell coordinates to be integers!");
  }
  const block: WorldBlockDefinition = { type: "block", block_type, position: [x, y, z] };
  const portal_destination: WorldId | undefined = opts?.portal_destination;
  if (portal_destination !== undefined) {
    if (!isPortalBlockType(block_type)) {
      throw new TypeError(
        "Only portal blocks (PORTAL, DUNGEON_PORTAL) may carry a portal destination!",
      );
    }
    block.portal_destination = portal_destination;
  }
  // Every growing block carries its stage, so "no stage" never has to mean
  // "stage 0" anywhere downstream
  const stages: number | null = getBlockGrowthStageCount(block_type);
  if (stages !== null) {
    const stage: number = opts?.growth_stage ?? 0;
    if (!Number.isInteger(stage) || stage < 0) {
      throw new TypeError(`Invalid growth stage: ${stage}`);
    }
    block.growth_stage = Math.min(stage, stages - 1);
  } else if (opts?.growth_stage !== undefined) {
    throw new TypeError(`${block_type} blocks do not grow!`);
  }
  // Every orientable block faces somewhere, and every container carries its
  // slots, so neither has to be guessed downstream
  if (isOrientableBlockType(block_type)) {
    const facing: BlockFacing = opts?.facing ?? DEFAULT_BLOCK_FACING;
    if (!isBlockFacing(facing)) {
      throw new TypeError(`Invalid block facing: '${String(facing)}'`);
    }
    block.facing = facing;
  } else if (opts?.facing !== undefined) {
    throw new TypeError(`${block_type} blocks have no facing!`);
  }
  const capacity: number | null = getBlockContainerCapacity(block_type);
  if (capacity !== null) {
    block.contents = containerSlots(capacity, opts?.contents);
  } else if (opts?.contents !== undefined) {
    throw new TypeError(`${block_type} blocks hold nothing!`);
  }
  return block;
}

/** The side an orientable block faces (south if somehow unset), null for any other. */
export function getWorldBlockFacing(block: WorldBlockDefinition): BlockFacing | null {
  if (!isOrientableBlockType(block.block_type)) {
    return null;
  }
  return block.facing ?? DEFAULT_BLOCK_FACING;
}

/**
 * A container block's slots (padded to its capacity if somehow short),
 * null for a block that holds nothing.
 */
export function getWorldBlockContents(
  block: WorldBlockDefinition,
): (IInventoryItem | null)[] | null {
  const capacity: number | null = getBlockContainerCapacity(block.block_type);
  if (capacity === null) {
    return null;
  }
  return containerSlots(capacity, (block.contents ?? []).slice(0, capacity));
}

/**
 * The growth stage of a block: its `growth_stage` for a growing block
 * (0 if somehow unset), null for a block that never grows.
 */
export function getWorldBlockGrowthStage(block: WorldBlockDefinition): number | null {
  if (getBlockGrowthStageCount(block.block_type) === null) {
    return null;
  }
  return block.growth_stage ?? 0;
}

/**
 * Whether a growing block has reached its last stage (a ripe crop, a full
 * hive). Always false for blocks that never grow.
 */
export function isWorldBlockFullyGrown(block: WorldBlockDefinition): boolean {
  const stages: number | null = getBlockGrowthStageCount(block.block_type);
  return stages !== null && (block.growth_stage ?? 0) >= stages - 1;
}

export function isBlockYInWorldBounds(y: number): boolean {
  return Number.isInteger(y) && y >= MIN_BLOCK_Y && y <= MAX_BLOCK_Y;
}
