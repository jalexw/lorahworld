// setWorldInventoryOnDeath.ts
//
// Persists an admin's `setInventoryOnDeath` command: writes the world's (or
// every world's) `inventory_on_death` column so the rule survives the world
// worker being torn down, and so a world that is not currently loaded boots
// with it. The live side — pushing the rule into running workers, where it
// decides what the next death drops — is the
// WorldInventoryOnDeathController's job.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  InventoryOnDeathSetting,
  WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

import type { ISetWorldInventoryOnDeathOpts } from "@lorahworld/game-server/storage/world-storage-types";

export type { ISetWorldInventoryOnDeathOpts };

/**
 * Write the inventory-on-death rule to one world (or to every world when no
 * world id is given) and return the updated world definitions. An empty
 * result means the named world does not exist.
 */
export default async function setWorldInventoryOnDeath(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldInventoryOnDeathOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    inventory_on_death: opts.inventory_on_death,
  };

  let query = db.updateTable("worlds").set(update);
  if (opts.world_id) {
    query = query.where("id", "=", opts.world_id);
  }
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
