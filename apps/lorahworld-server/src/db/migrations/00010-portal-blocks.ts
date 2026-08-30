// 00010-portal-blocks.ts
//
// Portal blocks: a PORTAL voxel block carries the id of the world it leads
// to, and standing in its cell teleports the player there. The destination
// rides on the block's world_blocks row as a nullable text column — null for
// every other block type (and for an inert portal). Deliberately NOT a
// foreign key to worlds.id: a portal may outlive the world it points at (the
// world can be deleted), and a dangling destination is handled at contact
// time (the swap is refused) rather than by cascading rows away.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .addColumn("portal_destination", "text")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("world_blocks")
    .dropColumn("portal_destination")
    .execute();
}
