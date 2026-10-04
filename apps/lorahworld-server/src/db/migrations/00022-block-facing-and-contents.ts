// 00022-block-facing-and-contents.ts
//
// Orientable and container blocks (see packages/lorahworld-common/src/
// Blocks): a stair or a chest carries the side its front faces, and a chest
// what it holds — one inventory stack or null per slot — on its world_blocks
// row, so a restart keeps every castle's stairs turned the way they were
// built and every chest's loot where it was left. Both nullable, null for
// every block that has neither (a container saved without contents loads
// empty; an orientable block without a facing faces south).
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .addColumn("facing", "text")
    .addColumn("contents", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .dropColumn("contents")
    .dropColumn("facing")
    .execute();
}
