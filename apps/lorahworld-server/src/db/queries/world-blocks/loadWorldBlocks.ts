import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  createEmptyWorldBlockData,
  setWorldBlock,
  type IWorldBlockData,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";
import { WORLD_BLOCK_ROW_COLUMNS, worldBlockFromRow } from "./world-block-row-mapping";

/**
 * Load every persisted voxel block for a world into the in-memory block
 * record used by the game state. Rows with an unknown block type are skipped
 * and stray or corrupt per-block values (a facing that is no side, a chest's
 * contents that fail the item schema) dropped, with a warning, so one bad
 * row can't take the world down (see `world-block-row-mapping.ts`). Blocks
 * go in through `setWorldBlock`, so the chunk index and the growth index of
 * the crops and hives are built exactly as the game loop keeps them.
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
    .select(WORLD_BLOCK_ROW_COLUMNS)
    .where("world_id", "=", world_id)
    .execute();

  const data: IWorldBlockData = createEmptyWorldBlockData();

  for (const row of rows) {
    const block: WorldBlockDefinition | null = worldBlockFromRow(row, world_id, logger);
    if (block) {
      setWorldBlock(data, block, chunk_size);
    }
  }

  // Loading is not an edit: the record starts at revision 0, like an empty one
  data.revision = 0;
  return data;
}
