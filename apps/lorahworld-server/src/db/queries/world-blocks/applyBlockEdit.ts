import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { TPersistedBlockEdit } from "@lorahworld/common/Blocks";

export interface IApplyBlockEditOpts {
  world_id: string;
  chunk_size: number;
  edit: TPersistedBlockEdit;
}

/**
 * Persist one player block edit: a placement upserts the cell's row (the
 * game loop already validated the cell was empty; upsert keeps the write
 * idempotent under retries), a break deletes it.
 */
export default async function applyBlockEdit(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, chunk_size, edit }: IApplyBlockEditOpts,
): Promise<void> {
  switch (edit.kind) {
    case "blockPlaced": {
      const [x, y, z] = edit.block.position;
      const chunk_x = Math.floor(x / chunk_size);
      const chunk_y = Math.floor(z / chunk_size);
      await db
        .insertInto("world_blocks")
        .values({
          world_id,
          x,
          y,
          z,
          block_type: edit.block.block_type,
          chunk_x,
          chunk_y,
          placed_by_uid: edit.by_uid,
          portal_destination: edit.block.portal_destination ?? null,
        })
        .onConflict((oc) =>
          oc.columns(["world_id", "x", "y", "z"]).doUpdateSet({
            block_type: edit.block.block_type,
            placed_by_uid: edit.by_uid,
            portal_destination: edit.block.portal_destination ?? null,
          }),
        )
        .execute();
      return;
    }
    case "blockBroken": {
      const [x, y, z] = edit.position;
      await db
        .deleteFrom("world_blocks")
        .where("world_id", "=", world_id)
        .where("x", "=", x)
        .where("y", "=", y)
        .where("z", "=", z)
        .execute();
      return;
    }
  }
}
