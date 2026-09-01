import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  blockCellChunkId,
  blockCellKey,
  createWorldBlock,
  isValidBlockType,
  type IWorldBlockData,
} from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";

/**
 * Load every persisted voxel block for a world into the in-memory block
 * record used by the game state. Rows with an unknown block type are skipped
 * (with a warning) so one bad row can't take the world down.
 */
export default async function loadWorldBlocks(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: string,
  chunk_size: number,
  logger?: ILogger,
): Promise<IWorldBlockData> {
  const rows = await db
    .selectFrom("world_blocks")
    .select(["x", "y", "z", "block_type", "portal_destination"])
    .where("world_id", "=", world_id)
    .execute();

  const data: IWorldBlockData = {
    blocks: {},
    chunks: {},
    revision: 0,
  };

  for (const row of rows) {
    if (!isValidBlockType(row.block_type)) {
      logger?.warn(
        `Skipping block row at (${row.x},${row.y},${row.z}) for world '${world_id}': unknown block type '${row.block_type}'`,
      );
      continue;
    }
    const key = blockCellKey(row.x, row.y, row.z);
    // Only PORTAL rows carry a destination; a stray value on any other type
    // (a corrupt row) is dropped rather than taking the world down.
    const portal_destination: string | null =
      row.block_type === "PORTAL" ? row.portal_destination : null;
    data.blocks[key] = createWorldBlock(
      row.block_type,
      [row.x, row.y, row.z],
      portal_destination !== null ? { portal_destination } : undefined,
    );
    const chunk_id = blockCellChunkId(row.x, row.z, chunk_size);
    const chunk_keys = data.chunks[chunk_id];
    if (chunk_keys) {
      chunk_keys.push(key);
    } else {
      data.chunks[chunk_id] = [key];
    }
  }

  return data;
}
