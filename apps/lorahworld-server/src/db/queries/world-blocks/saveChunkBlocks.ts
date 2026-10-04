import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewWorldBlocksTableRow } from "@/db/tables/world-blocks";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { worldBlockRowColumns } from "./world-block-row-mapping";

export interface ISaveChunkBlocksOpts {
  world_id: string;
  chunk_x: number;
  chunk_y: number;
  blocks: readonly WorldBlockDefinition[];
}

/**
 * Persist the voxel blocks generated for one chunk (tree trunks, canopies,
 * wild bee hives with the stage they were found at, a castle's stairs with
 * their facing and its loot chests with what they hold).
 * Idempotent, and never overwrites an existing row: if a player has already
 * edited a cell, their edit wins over a regenerated block.
 */
export default async function saveChunkBlocks(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, chunk_x, chunk_y, blocks }: ISaveChunkBlocksOpts,
): Promise<void> {
  if (blocks.length === 0) {
    return;
  }
  const rows: NewWorldBlocksTableRow[] = blocks.map(
    (block): NewWorldBlocksTableRow => ({
      world_id,
      x: block.position[0],
      y: block.position[1],
      z: block.position[2],
      block_type: block.block_type,
      chunk_x,
      chunk_y,
      placed_by_uid: null,
      ...worldBlockRowColumns(block),
    }),
  );
  await db
    .insertInto("world_blocks")
    .values(rows)
    .onConflict((oc) => oc.columns(["world_id", "x", "y", "z"]).doNothing())
    .execute();
}
