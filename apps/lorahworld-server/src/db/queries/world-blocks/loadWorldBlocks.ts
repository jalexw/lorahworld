import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  createEmptyWorldBlockData,
  createWorldBlock,
  getBlockGrowthStageCount,
  isValidBlockType,
  setWorldBlock,
  type IWorldBlockData,
} from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";

/**
 * Load every persisted voxel block for a world into the in-memory block
 * record used by the game state. Rows with an unknown block type are skipped
 * (with a warning) so one bad row can't take the world down. Blocks go in
 * through `setWorldBlock`, so the chunk index and the growth index of the
 * crops and hives are built exactly as the game loop keeps them.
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
    .select(["x", "y", "z", "block_type", "portal_destination", "growth_stage"])
    .where("world_id", "=", world_id)
    .execute();

  const data: IWorldBlockData = createEmptyWorldBlockData();

  for (const row of rows) {
    if (!isValidBlockType(row.block_type)) {
      logger?.warn(
        `Skipping block row at (${row.x},${row.y},${row.z}) for world '${world_id}': unknown block type '${row.block_type}'`,
      );
      continue;
    }
    // Only PORTAL rows carry a destination, and only growing blocks a stage;
    // a stray value on any other type (a corrupt row) is dropped rather than
    // taking the world down. A growing block saved without a stage starts
    // at the first one, and a stage past the last is clamped to it.
    const portal_destination: string | null =
      row.block_type === "PORTAL" ? row.portal_destination : null;
    const grows: boolean = getBlockGrowthStageCount(row.block_type) !== null;
    setWorldBlock(
      data,
      createWorldBlock(row.block_type, [row.x, row.y, row.z], {
        ...(portal_destination !== null ? { portal_destination } : {}),
        ...(grows ? { growth_stage: Math.max(0, row.growth_stage ?? 0) } : {}),
      }),
      chunk_size,
    );
  }

  // Loading is not an edit: the record starts at revision 0, like an empty one
  data.revision = 0;
  return data;
}
