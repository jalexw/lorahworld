import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import { createWorldDefinitionSchema, type WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { NewWorldsTableRow } from "@/db/tables/worlds";
import z from "zod";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

const worldDefinitionSchema = createWorldDefinitionSchema(z)

/**
 * What inserting a new world did: stored it, or found its id or its name
 * (both unique) already taken.
 */
export type TCreateWorldResult =
  | { created: WorldDefinition }
  | { taken: "id" | "name" }

/**
 * Insert a brand new world row. A world whose id or name is already taken is
 * reported rather than inserted — the existing row is left untouched, so two
 * admins racing to create the same world never overwrite one another.
 */
export default async function createWorld(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>,
  newWorld: WorldDefinition
): Promise<TCreateWorldResult> {
  const parsed = await worldDefinitionSchema.safeParseAsync(newWorld);
  if (!parsed.success) {
    throw new TypeError(
      "Invalid world definition to create new world from!",
      {
        cause: parsed.error
      }
    )
  }

  const newWorldRow: NewWorldsTableRow = {
    id: newWorld.id,
    name: newWorld.name,
    terrain_generator: newWorld.terrain_generator,
    time_epoch_ms: newWorld.time_epoch_ms,
    mob_spawning: newWorld.mob_spawning,
    mob_despawning: newWorld.mob_despawning,
    ground_friction: newWorld.ground_friction,
    air_friction: newWorld.air_friction,
    atmosphere: newWorld.atmosphere,
    inventory_on_death: newWorld.inventory_on_death,
    dungeon_portals: newWorld.dungeon_portals,
    building: newWorld.building,
  };

  // No conflict target: skip the insert whichever unique column clashed.
  const row = await db
    .insertInto('worlds')
    .values(newWorldRow)
    .onConflict((oc) => oc.doNothing())
    .returning(WORLD_ROW_COLUMNS)
    .executeTakeFirst()
  if (row) {
    return { created: parseWorldRow(row) }
  }

  const sameId = await db
    .selectFrom('worlds')
    .select('id')
    .where('id', '=', newWorld.id)
    .executeTakeFirst()
  return { taken: sameId ? "id" : "name" }
}
