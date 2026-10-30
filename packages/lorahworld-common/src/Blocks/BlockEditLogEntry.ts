import type { WorldBlockDefinition, BlockCellPosition } from "./Block";
import type { TerrainDefinition } from "@/Terrain/Terrain";

/**
 * Block-grid happenings recorded by the game state builder while it applies
 * block edit inputs and ticks breaking progress (and farming growth). Like
 * the combat log, entries are drained by the tick pipeline: the post-tick
 * broadcast turns them into blockPlaced / blockBroken / blockUpdated /
 * blockBreakingStarted / blockBreakingStopped / mapEdited socket events
 * (stamping world id and timestamp), and the placements, breaks, updates
 * and map edits — the entries that change the world — are forwarded by the
 * world worker to the main thread for database persistence (except the
 * ephemeral ones a world puts up and takes down itself).
 */
export type TBlockPlacedLogEntry = {
  kind: "blockPlaced";
  block: WorldBlockDefinition;
  /** The placing player, or null when the world itself did it (a rift opening). */
  by_uid: string | null;
  /**
   * Set when the block is not to be persisted: the world put it there for
   * as long as its world runs (a dungeon rift's arch — see `@/Dungeons`), so
   * a restarted world never finds it standing. Broadcast like any other.
   */
  ephemeral?: true;
};

export type TBlockBrokenLogEntry = {
  kind: "blockBroken";
  position: BlockCellPosition;
  /** The breaking player, or null when the world itself did it (a rift closing). */
  by_uid: string | null;
  /** Set when the block removed was an ephemeral one (never persisted). */
  ephemeral?: true;
};

/**
 * A block changed in place without being placed or broken: a growing block
 * moved to another growth stage — a crop grew, a bee hive filled, or a
 * harvest started it over (see @/Farming). `block` is the block as it now
 * stands; `by_uid` is the harvesting player, or null when the world itself
 * did it (growth).
 */
export type TBlockUpdatedLogEntry = {
  kind: "blockUpdated";
  block: WorldBlockDefinition;
  by_uid: string | null;
};

/**
 * A player began breaking the block in a cell; it gives way after
 * `duration_seconds` of uninterrupted mining. Clients draw the crack
 * overlay on the block, paced to that duration.
 */
export type TBlockBreakingStartedLogEntry = {
  kind: "blockBreakingStarted";
  position: BlockCellPosition;
  by_uid: string;
  duration_seconds: number;
};

/**
 * A player stopped breaking a block before it gave way (released the
 * button, re-aimed, walked out of reach, died). Progress is forfeited.
 */
export type TBlockBreakingStoppedLogEntry = {
  kind: "blockBreakingStopped";
  position: BlockCellPosition;
  by_uid: string;
};

/** A terrain tile a map edit replaced, and the chunk it belongs to. */
export interface IMapEditedTerrain {
  chunk: [chunk_x: number, chunk_y: number];
  terrain: TerrainDefinition;
}

/**
 * Many cells changed at once by the map editor (see `@/MapEditor`): a
 * pre-made structure set down — the cells it claimed cleared, its blocks
 * laid — or the ground sculpted, with the ground cover resting on it moved
 * along. One entry, so a castle's thousands of blocks travel as one packed
 * event and one batch of writes rather than one of each per block. Every
 * cell is in at most one of `broken` (emptied) and `placed` (holding the
 * block given, whatever stood there before).
 */
export type TMapEditedLogEntry = {
  kind: "mapEdited";
  broken: BlockCellPosition[];
  placed: WorldBlockDefinition[];
  /** Terrain tiles replaced (the heights the brush moved), each as it now stands. */
  terrain: IMapEditedTerrain[];
  /** The map editor who made the edit. */
  by_uid: string;
};

export type TBlockEditLogEntry =
  | TBlockPlacedLogEntry
  | TBlockBrokenLogEntry
  | TBlockUpdatedLogEntry
  | TBlockBreakingStartedLogEntry
  | TBlockBreakingStoppedLogEntry
  | TMapEditedLogEntry;

/**
 * The entries that change the world — persisted, unless marked
 * `ephemeral`.
 */
export type TPersistedBlockEdit =
  | TBlockPlacedLogEntry
  | TBlockBrokenLogEntry
  | TBlockUpdatedLogEntry
  | TMapEditedLogEntry;

export function isPersistedBlockEdit(
  entry: TBlockEditLogEntry,
): entry is TPersistedBlockEdit {
  if (entry.kind === "blockPlaced" || entry.kind === "blockBroken") {
    return entry.ephemeral !== true;
  }
  return entry.kind === "blockUpdated" || entry.kind === "mapEdited";
}
