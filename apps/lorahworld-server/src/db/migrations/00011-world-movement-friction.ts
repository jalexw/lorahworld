// 00011-world-movement-friction.ts
//
// Per-world movement friction: how quickly a player's horizontal velocity
// bleeds away each physics step while on the ground (`ground_friction`) and
// while airborne (`air_friction`), as per-second coefficients (0 =
// frictionless; see packages/lorahworld-common/src/physics/MovementFriction.ts).
// The defaults reproduce exactly what the simulation hardcoded before this
// migration (0.9 / 0.98 of the velocity retained per 1/60 s step), so every
// existing world keeps moving the way it always has.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("ground_friction", "double precision", (col) =>
      col.notNull().defaultTo(6),
    )
    .execute();
  await db.schema
    .alterTable("worlds")
    .addColumn("air_friction", "double precision", (col) =>
      col.notNull().defaultTo(1.2),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("air_friction").execute();
  await db.schema.alterTable("worlds").dropColumn("ground_friction").execute();
}
