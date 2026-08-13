import type { WorldBlockDefinition, BlockCellPosition } from "./Block";

/**
 * Block-grid happenings recorded by the game state builder while it applies
 * placeBlock / breakBlock inputs. Like the combat log, entries are drained
 * by the tick pipeline: the post-tick broadcast turns them into blockPlaced /
 * blockBroken socket events (stamping world id and timestamp), and the world
 * worker forwards them to the main thread for database persistence.
 */
export type TBlockEditLogEntry =
  | {
      kind: "blockPlaced";
      block: WorldBlockDefinition;
      by_uid: string;
    }
  | {
      kind: "blockBroken";
      position: BlockCellPosition;
      by_uid: string;
    };
