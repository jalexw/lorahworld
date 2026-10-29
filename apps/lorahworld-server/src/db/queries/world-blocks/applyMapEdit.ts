import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewWorldBlocksTableRow } from "@/db/tables/world-blocks";
import type { BlockCellPosition, TMapEditedLogEntry } from "@lorahworld/common/Blocks";
import { worldBlockRowColumns } from "./world-block-row-mapping";
import saveEditedTerrain from "../world-terrain/saveEditedTerrain";

export interface IApplyMapEditOpts {
  world_id: string;
  chunk_size: number;
  edit: TMapEditedLogEntry;
}

/** Rows (or cells) per statement: well under Postgres's 65,535 parameters a statement. */
export const MAP_EDIT_BATCH_SIZE = 500 as const satisfies number;

function batches<T>(items: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += MAP_EDIT_BATCH_SIZE) {
    out.push(items.slice(i, i + MAP_EDIT_BATCH_SIZE));
  }
  return out;
}

/**
 * Persist one map edit (a prefab set down, a stroke of the terrain brush):
 * its emptied cells deleted, its placed blocks upserted over whatever stood
 * there, and its reshaped terrain tiles rewritten — in batches, so a
 * castle's thousands of blocks are a handful of statements. Run it in one
 * transaction (see world-runtime.ts) so the edit lands whole. Idempotent
 * under retries, like every block edit.
 */
export default async function applyMapEdit(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, chunk_size, edit }: IApplyMapEditOpts,
): Promise<void> {
  for (const cells of batches<BlockCellPosition>(edit.broken)) {
    await db
      .deleteFrom("world_blocks")
      .where("world_id", "=", world_id)
      .where((eb) =>
        eb.or(cells.map(([x, y, z]) => eb.and([eb("x", "=", x), eb("y", "=", y), eb("z", "=", z)]))),
      )
      .execute();
  }
  for (const blocks of batches(edit.placed)) {
    const rows: NewWorldBlocksTableRow[] = blocks.map((block): NewWorldBlocksTableRow => {
      const [x, y, z] = block.position;
      return {
        world_id,
        x,
        y,
        z,
        block_type: block.block_type,
        chunk_x: Math.floor(x / chunk_size),
        chunk_y: Math.floor(z / chunk_size),
        placed_by_uid: edit.by_uid,
        ...worldBlockRowColumns(block),
      };
    });
    await db
      .insertInto("world_blocks")
      .values(rows)
      .onConflict((oc) =>
        oc.columns(["world_id", "x", "y", "z"]).doUpdateSet((eb) => ({
          block_type: eb.ref("excluded.block_type"),
          placed_by_uid: eb.ref("excluded.placed_by_uid"),
          portal_destination: eb.ref("excluded.portal_destination"),
          growth_stage: eb.ref("excluded.growth_stage"),
          facing: eb.ref("excluded.facing"),
          contents: eb.ref("excluded.contents"),
        })),
      )
      .execute();
  }
  await saveEditedTerrain(db, { world_id, terrain: edit.terrain });
}
