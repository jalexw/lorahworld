import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDungeonProgress } from "@lorahworld/common/Dungeons";
import { sql } from "@/db/sql";

export interface ISaveWorldDungeonProgressOpts {
  world_id: string;
  progress: WorldDungeonProgress;
}

/**
 * Record how far a dungeon has been cleared: the slain roster replaces the
 * stored one, and the dungeon's clear time is stamped the first time it is
 * saved cleared (and kept after). Idempotent, so the persistence queue may
 * retry it; a dungeon deleted meanwhile updates nothing.
 */
export default async function saveWorldDungeonProgress(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, progress }: ISaveWorldDungeonProgressOpts,
): Promise<void> {
  const slain_spawn_ids: string = JSON.stringify(progress.slain_spawn_ids);
  if (!progress.cleared) {
    await db
      .updateTable("world_dungeons")
      .set({ slain_spawn_ids, cleared_at: null })
      .where("world_id", "=", world_id)
      .execute();
    return;
  }
  await db
    .updateTable("world_dungeons")
    .set({ slain_spawn_ids, cleared_at: sql<string>`coalesce(cleared_at, now())` })
    .where("world_id", "=", world_id)
    .execute();
}
