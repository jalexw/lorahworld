// setWorldBuilding.ts
//
// Persists an admin's `setBuilding` command: writes the world's (or every
// world's) `building` column so the setting survives the world worker being
// torn down, and so a world that is not currently loaded boots with it.
// "Every world" leaves the dungeons alone — their walls stand because
// building is off there, so only naming a dungeon switches one. The live
// side — pushing the setting into running workers — is the
// WorldBuildingController's job.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  BuildingSetting,
  WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

export interface ISetWorldBuildingOpts {
  /** World to set; omit (or null) to set every world's but the dungeons'. */
  world_id?: string | null;
  /** The setting to store. */
  building: BuildingSetting;
}

/**
 * Write the building setting to one world (dungeons included), or to every
 * world but the dungeons when no world id is given, and return the updated
 * world definitions. An empty result means the named world does not exist.
 */
export default async function setWorldBuilding(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldBuildingOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    building: opts.building,
  };

  let query = db.updateTable("worlds").set(update);
  query = opts.world_id
    ? query.where("id", "=", opts.world_id)
    : query.where("id", "not in", (eb) => eb.selectFrom("world_dungeons").select("world_id"));
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
