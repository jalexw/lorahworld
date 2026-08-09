// setWorldTimeOverride.ts
//
// Persists an admin's `setTime` command. The world's original `time_epoch_ms`
// is deliberately left alone: the override records that the world read
// `phase` at `applied_at_ms`, and its effective clock epoch is derived from
// that (see resolveWorldTimeEpochMs in WorldTime.ts).

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { WorldsTableRowUpdate } from "@/db/tables/worlds";
import { normalizeDaylightCyclePhase } from "@lorahworld/common/WorldTime";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

export interface ISetWorldTimeOverrideOpts {
  /** World to set the time in; omit (or null) to set every world's time. */
  world_id?: string | null;
  /** Daylight cycle value to set; normalized into [0, 1) before it is stored. */
  daylight_cycle: number;
  /** Unix timestamp (ms) the override takes effect at. */
  applied_at_ms: number;
  /** uid of the admin running the command. */
  applied_by_uid: string;
}

/**
 * Write the time override to one world (or to every world when no world id is
 * given) and return the updated world definitions. An empty result means the
 * named world does not exist.
 */
export default async function setWorldTimeOverride(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ISetWorldTimeOverrideOpts,
): Promise<readonly WorldDefinition[]> {
  const update: WorldsTableRowUpdate = {
    time_override_phase: normalizeDaylightCyclePhase(opts.daylight_cycle),
    time_override_at_ms: opts.applied_at_ms,
    time_override_by_uid: opts.applied_by_uid,
  };

  let query = db.updateTable("worlds").set(update);
  if (opts.world_id) {
    query = query.where("id", "=", opts.world_id);
  }
  const rows = await query.returning(WORLD_ROW_COLUMNS).execute();

  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
