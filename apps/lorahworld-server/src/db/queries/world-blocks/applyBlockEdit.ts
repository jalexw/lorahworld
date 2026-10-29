import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { TPersistedBlockEdit } from "@lorahworld/common/Blocks";
import {
  worldBlockRowColumns,
  type IWorldBlockRowColumns,
} from "./world-block-row-mapping";
import applyMapEdit from "./applyMapEdit";

export interface IApplyBlockEditOpts {
  world_id: string;
  chunk_size: number;
  edit: TPersistedBlockEdit;
}

/**
 * Persist one block edit: a placement upserts the cell's row (the game loop
 * already validated the cell; upsert keeps the write idempotent under
 * retries, and lets a placement replace what stood there — a crop sown on
 * tilled soil), a break deletes it, an update (a growing block moving
 * to another stage, a chest's contents changing) rewrites the row's type
 * and per-block columns, keeping whoever placed it, and a map edit (a
 * prefab, a stroke of the terrain brush) does its batch (see
 * applyMapEdit.ts — give it a transaction).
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
      const columns: IWorldBlockRowColumns = worldBlockRowColumns(edit.block);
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
          ...columns,
        })
        .onConflict((oc) =>
          oc.columns(["world_id", "x", "y", "z"]).doUpdateSet({
            block_type: edit.block.block_type,
            placed_by_uid: edit.by_uid,
            ...columns,
          }),
        )
        .execute();
      return;
    }
    case "blockUpdated": {
      const [x, y, z] = edit.block.position;
      const columns: IWorldBlockRowColumns = worldBlockRowColumns(edit.block);
      await db
        .insertInto("world_blocks")
        .values({
          world_id,
          x,
          y,
          z,
          block_type: edit.block.block_type,
          chunk_x: Math.floor(x / chunk_size),
          chunk_y: Math.floor(z / chunk_size),
          placed_by_uid: null,
          ...columns,
        })
        .onConflict((oc) =>
          oc.columns(["world_id", "x", "y", "z"]).doUpdateSet({
            block_type: edit.block.block_type,
            growth_stage: columns.growth_stage,
            facing: columns.facing,
            contents: columns.contents,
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
    case "mapEdited":
      await applyMapEdit(db, { world_id, chunk_size, edit });
      return;
    default: {
      const _exhaustive: never = edit;
      void _exhaustive;
    }
  }
}
