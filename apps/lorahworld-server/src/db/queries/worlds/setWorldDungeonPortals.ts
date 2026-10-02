// setWorldDungeonPortals.ts
//
// Persists an admin's `setDungeonPortals` command: writes the world's (or
// every world's) `dungeon_portals` column so the setting survives the world
// worker being torn down, and so a world that is not currently loaded boots
// with it. Dungeon worlds are left alone — rifts never open inside one. The
// live side — pushing the setting into running workers, closing their rifts
// when disabled — is the WorldDungeonPortalsController's job.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  DungeonPortalsSetting,
  WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

export interface ISetWorldDungeonPortalsOpts {
  /** World to set; omit (or null) to set every world's setting. */
  world_id?: string | null;
  /** The setting to store. */
  dungeon_portals: DungeonPortalsSetting;
}

/**
 * Write the dungeon portal setting to one world (or to every world when no
 * world id is given), dungeons excepted, and return the updated world
 * definitions. An empty result means the named world does not exist (or is
 * a dungeon).
 */
export default async function setWorldDungeonPortals(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldDungeonPortalsOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    dungeon_portals: opts.dungeon_portals,
  };

  let query = db
    .updateTable("worlds")
    .set(update)
    .where("id", "not in", (eb) => eb.selectFrom("world_dungeons").select("world_id"));
  if (opts.world_id) {
    query = query.where("id", "=", opts.world_id);
  }
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
