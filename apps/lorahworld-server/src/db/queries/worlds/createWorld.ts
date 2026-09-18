import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import { createWorldDefinitionSchema, type WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { NewWorldsTableRow } from "@/db/tables/worlds";
import z from "zod";

const worldDefinitionSchema = createWorldDefinitionSchema(z)

export default async function createWorld(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>,
  newWorld: WorldDefinition
): Promise<void> {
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
  };

  await db.insertInto('worlds').values(newWorldRow).execute()
}
