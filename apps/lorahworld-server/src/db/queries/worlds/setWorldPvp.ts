// setWorldPvp.ts
//
// Persists an admin's `setPvp` command: writes the world's (or every
// world's) `pvp` column so the setting survives the world worker being torn
// down, and so a world that is not currently loaded boots with it. The live
// side — pushing the setting into running workers, where it decides the next
// blow one player strikes another — is the WorldPvpController's job.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

import type { ISetWorldPvpOpts } from "@lorahworld/game-server/storage/world-storage-types";

export type { ISetWorldPvpOpts };

/**
 * Write the PvP setting to one world (or to every world when no
 * world id is given) and return the updated world definitions. An empty
 * result means the named world does not exist.
 */
export default async function setWorldPvp(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldPvpOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    pvp: opts.pvp,
  };

  let query = db.updateTable("worlds").set(update);
  if (opts.world_id) {
    query = query.where("id", "=", opts.world_id);
  }
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
