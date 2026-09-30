// 00019-block-growth-stage.ts
//
// Growing blocks (see packages/lorahworld-common/src/Farming): a crop or a
// bee hive carries the growth stage it has reached — a sprout or ripe
// wheat, an empty or a full hive — on its world_blocks row, so a restart
// keeps every field and hive where it was. A nullable integer, null for
// every block that never grows (and read as stage 0 for a growing block
// saved without one).
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .addColumn("growth_stage", "integer")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .dropColumn("growth_stage")
    .execute();
}
