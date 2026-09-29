import type {
  ColumnType,
  Insertable,
  Selectable,
  Updateable,
} from "@schemavaults/dbh";

/**
 * One row per occupied voxel block cell on a world's integer lattice. Rows
 * are written by chunk generation (trees) and by players building
 * (placeBlock, and startBreakingBlock once the break completes); (world_id, x, y, z) is the primary key because
 * a cell holds at most one block. chunk_x / chunk_y are denormalized so a
 * chunk's blocks can be gathered with the same lookup shape as its terrain.
 */
export interface LorahworldWorldBlocksTable {
  world_id: string;
  x: number;
  y: number;
  z: number;
  block_type: string;
  chunk_x: number;
  chunk_y: number;
  /** The player who placed it; null for world-generated blocks. */
  placed_by_uid: string | null;
  /** World a PORTAL block leads to; null for every other block type. */
  portal_destination: string | null;
  /**
   * The growth stage of a growing block (a crop, a bee hive — see
   * @lorahworld/common/Farming); null for every other block type.
   */
  growth_stage: ColumnType<number | null, number | null | undefined, number | null>;
  created_at: ColumnType<Date, string | undefined, never>;
}

export type WorldBlocksTableRow = Selectable<LorahworldWorldBlocksTable>;
export type NewWorldBlocksTableRow = Insertable<LorahworldWorldBlocksTable>;
export type WorldBlocksTableRowUpdate = Updateable<LorahworldWorldBlocksTable>;
