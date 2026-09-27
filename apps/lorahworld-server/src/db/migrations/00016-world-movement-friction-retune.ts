// 00016-world-movement-friction-retune.ts
//
// The movement model was retuned to feel like Minecraft (see
// packages/lorahworld-common/src/physics/PlayerMovementTuning.ts): friction
// no longer sets a player's top speed, only how quickly they get up to it
// and stop, and the shipped defaults moved from the original 6 / 1.2 to
// 11 / 1.9 (Minecraft's footing and air drag). Worlds still on the old
// defaults are moved to the new ones so they get the retuned feel; a world
// an operator tuned by hand keeps its values. The column defaults follow.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

const OLD_GROUND_FRICTION = 6;
const OLD_AIR_FRICTION = 1.2;
const NEW_GROUND_FRICTION = 11;
const NEW_AIR_FRICTION = 1.9;

export async function up(db: Kysely<any>): Promise<void> {
  await db
    .updateTable("worlds")
    .set({ ground_friction: NEW_GROUND_FRICTION })
    .where("ground_friction", "=", OLD_GROUND_FRICTION)
    .execute();
  await db
    .updateTable("worlds")
    .set({ air_friction: NEW_AIR_FRICTION })
    .where("air_friction", "=", OLD_AIR_FRICTION)
    .execute();
  await sql`ALTER TABLE "worlds" ALTER COLUMN "ground_friction" SET DEFAULT ${sql.lit(NEW_GROUND_FRICTION)}`.execute(db);
  await sql`ALTER TABLE "worlds" ALTER COLUMN "air_friction" SET DEFAULT ${sql.lit(NEW_AIR_FRICTION)}`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE "worlds" ALTER COLUMN "ground_friction" SET DEFAULT ${sql.lit(OLD_GROUND_FRICTION)}`.execute(db);
  await sql`ALTER TABLE "worlds" ALTER COLUMN "air_friction" SET DEFAULT ${sql.lit(OLD_AIR_FRICTION)}`.execute(db);
  await db
    .updateTable("worlds")
    .set({ ground_friction: OLD_GROUND_FRICTION })
    .where("ground_friction", "=", NEW_GROUND_FRICTION)
    .execute();
  await db
    .updateTable("worlds")
    .set({ air_friction: OLD_AIR_FRICTION })
    .where("air_friction", "=", NEW_AIR_FRICTION)
    .execute();
}
