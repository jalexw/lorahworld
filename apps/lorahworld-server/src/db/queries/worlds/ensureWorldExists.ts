import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  WorldDefinition,
  WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";
import type { NewWorldsTableRow } from "@/db/tables/worlds";
import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

export interface IEnsureWorldExistsOpts {
  id: string;
  name: string;
  terrain_generator: string;
  /** Mob spawning setting for a newly created row (stored row wins). */
  mob_spawning: MobSpawningSetting;
  /** Mob despawning setting for a newly created row (stored row wins). */
  mob_despawning: MobDespawningSetting;
  /** Movement friction for a newly created row (stored row wins). */
  movement_friction: WorldMovementFriction;
  /** Atmosphere type for a newly created row (stored row wins). */
  atmosphere: AtmosphereTypeId;
  /** Inventory-on-death rule for a newly created row (stored row wins). */
  inventory_on_death: InventoryOnDeathSetting;
  /** Dungeon portal setting for a newly created row (stored row wins). */
  dungeon_portals: DungeonPortalsSetting;
  /** Building setting for a newly created row (stored row wins). */
  building: BuildingSetting;
}

/**
 * Insert the world row if it does not exist yet, then return the stored
 * definition. The database row wins over the provided defaults so an existing
 * world keeps the terrain generator it was created with.
 */
export default async function ensureWorldExists(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: IEnsureWorldExistsOpts,
): Promise<WorldDefinition> {
  const newWorldRow: NewWorldsTableRow = {
    id: opts.id,
    name: opts.name,
    terrain_generator: opts.terrain_generator,
    mob_spawning: opts.mob_spawning,
    mob_despawning: opts.mob_despawning,
    ground_friction: opts.movement_friction.ground_friction,
    air_friction: opts.movement_friction.air_friction,
    atmosphere: opts.atmosphere,
    inventory_on_death: opts.inventory_on_death,
    dungeon_portals: opts.dungeon_portals,
    building: opts.building,
  };
  await db
    .insertInto("worlds")
    .values(newWorldRow)
    .onConflict((oc) => oc.column("id").doNothing())
    .execute();

  const row = await db
    .selectFrom("worlds")
    .select(WORLD_ROW_COLUMNS)
    .where("id", "=", opts.id)
    .executeTakeFirst();
  if (!row) {
    throw new Error(
      `Failed to load world '${opts.id}' immediately after ensuring it exists!`,
    );
  }

  return parseWorldRow(row, {
    // terrain_generator predates NOT NULL enforcement in very old rows
    fallback_terrain_generator: opts.terrain_generator,
  });
}
