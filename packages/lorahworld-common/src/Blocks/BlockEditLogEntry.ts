import type { WorldBlockDefinition, BlockCellPosition } from "./Block";

/**
 * Block-grid happenings recorded by the game state builder while it applies
 * block edit inputs and ticks breaking progress. Like the combat log, entries
 * are drained by the tick pipeline: the post-tick broadcast turns them into
 * blockPlaced / blockBroken / blockBreakingStarted / blockBreakingStopped
 * socket events (stamping world id and timestamp), and the placements and
 * breaks — the entries that change the world — are forwarded by the world
 * worker to the main thread for database persistence.
 */
export type TBlockPlacedLogEntry = {
  kind: "blockPlaced";
  block: WorldBlockDefinition;
  by_uid: string;
};

export type TBlockBrokenLogEntry = {
  kind: "blockBroken";
  position: BlockCellPosition;
  by_uid: string;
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
  | TBlockBreakingStartedLogEntry
  | TBlockBreakingStoppedLogEntry;

/** The entries that changed the block grid and therefore get persisted. */
export type TPersistedBlockEdit = TBlockPlacedLogEntry | TBlockBrokenLogEntry;

export function isPersistedBlockEdit(
  entry: TBlockEditLogEntry,
): entry is TPersistedBlockEdit {
  return entry.kind === "blockPlaced" || entry.kind === "blockBroken";
}
