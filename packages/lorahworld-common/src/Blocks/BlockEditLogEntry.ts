import type { WorldBlockDefinition, BlockCellPosition } from "./Block";

/**
 * Block-grid happenings recorded by the game state builder while it applies
 * block edit inputs and ticks breaking progress (and farming growth). Like
 * the combat log, entries are drained by the tick pipeline: the post-tick
 * broadcast turns them into blockPlaced / blockBroken / blockUpdated /
 * blockBreakingStarted / blockBreakingStopped socket events (stamping world
 * id and timestamp), and the placements, breaks and updates — the entries
 * that change the world — are forwarded by the world worker to the main
 * thread for database persistence (except the ephemeral ones a world puts up
 * and takes down itself).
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

export type TBlockEditLogEntry =
  | TBlockPlacedLogEntry
  | TBlockBrokenLogEntry
  | TBlockUpdatedLogEntry
  | TBlockBreakingStartedLogEntry
  | TBlockBreakingStoppedLogEntry;

/**
 * The entries that change the block grid — persisted, unless marked
 * `ephemeral`.
 */
export type TPersistedBlockEdit =
  | TBlockPlacedLogEntry
  | TBlockBrokenLogEntry
  | TBlockUpdatedLogEntry;

export function isPersistedBlockEdit(
  entry: TBlockEditLogEntry,
): entry is TPersistedBlockEdit {
  if (entry.kind === "blockPlaced" || entry.kind === "blockBroken") {
    return entry.ephemeral !== true;
  }
  return entry.kind === "blockUpdated";
}
