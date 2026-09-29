// setWorldMobSpawning.ts
//
// Persists an admin's `setMobSpawning` command: writes the world's (or every
// world's) `mob_spawning` column so the setting survives the world worker
// being torn down, and so a world that is not currently loaded boots with
// it. The live side — pushing the setting into running workers, which also
// clears the mobs a world no longer lets in (its monsters when it turns
// peaceful, every mob when it turns no-mobs) — is the
// WorldMobSpawningController's job.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  MobSpawningSetting,
  WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

export interface ISetWorldMobSpawningOpts {
  /** World to set; omit (or null) to set every world's mob spawning. */
  world_id?: string | null;
  /** The setting to store. */
  mob_spawning: MobSpawningSetting;
}

/**
 * Write the mob spawning setting to one world (or to every world when no
 * world id is given) and return the updated world definitions. An empty
 * result means the named world does not exist.
 */
export default async function setWorldMobSpawning(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldMobSpawningOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    mob_spawning: opts.mob_spawning,
  };

  let query = db.updateTable("worlds").set(update);
  if (opts.world_id) {
    query = query.where("id", "=", opts.world_id);
  }
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
