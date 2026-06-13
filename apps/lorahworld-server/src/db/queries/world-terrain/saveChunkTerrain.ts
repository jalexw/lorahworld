import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewWorldTerrainTableRow } from "@/db/tables/world-terrain";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";

export interface ISaveChunkTerrainOpts {
  world_id: string;
  chunk_x: number;
  chunk_y: number;
  terrains: readonly TerrainDefinition[];
}

/**
 * Persist all terrain definitions generated for one chunk. Idempotent: rows
 * that already exist (by terrain id) are left untouched.
 */
export default async function saveChunkTerrain(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, chunk_x, chunk_y, terrains }: ISaveChunkTerrainOpts,
): Promise<void> {
  if (terrains.length === 0) {
    return;
  }
  const rows: NewWorldTerrainTableRow[] = terrains.map(
    (terrain): NewWorldTerrainTableRow => ({
      id: terrain.id,
      world_id,
      chunk_x,
      chunk_y,
      geometry_type: terrain.geometry_type,
      terrain_type: terrain.terrain_type,
      definition: JSON.stringify(terrain),
    }),
  );
  await db
    .insertInto("world_terrain")
    .values(rows)
    .onConflict((oc) => oc.column("id").doNothing())
    .execute();
}
