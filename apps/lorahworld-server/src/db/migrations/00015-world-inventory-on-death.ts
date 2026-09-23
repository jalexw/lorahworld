// 00015-world-inventory-on-death.ts
//
// Per-world inventory-on-death rule (see packages/lorahworld-common/src/
// WorldDefinition.ts): 'keep_all' — a killed player respawns with everything,
// how every world has always behaved, hence the default; 'drop_all' — their
// whole inventory spills out where they fell, to be picked up again before
// it expires; 'keep_equipment' — blocks, food and other resources spill out
// but weapons, tools and spell foci stay in their pockets. Admins switch it
// live with /ondeath; new worlds take DEFAULT_INVENTORY_ON_DEATH.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("inventory_on_death", "text", (col) =>
      col.notNull().defaultTo("keep_all"),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .dropColumn("inventory_on_death")
    .execute();
}
