import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewWorldTerrainTableRow } from "@/db/tables/world-terrain";
import type { IMapEditedTerrain } from "@lorahworld/common/Blocks";

export interface ISaveEditedTerrainOpts {
  world_id: string;
  terrain: readonly IMapEditedTerrain[];
}

/**
 * Persist terrain tiles the map editor reshaped (see `@lorahworld/common/MapEditor`):
 * each tile's row rewritten with its new definition, or written afresh if
 * somehow missing. Idempotent, so a retried write lands the same.
 */
export default async function saveEditedTerrain(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { world_id, terrain }: ISaveEditedTerrainOpts,
): Promise<void> {
  if (terrain.length === 0) {
    return;
  }
  const rows: NewWorldTerrainTableRow[] = terrain.map(
    ({ chunk: [chunk_x, chunk_y], terrain: definition }): NewWorldTerrainTableRow => ({
      id: definition.id,
      world_id,
      chunk_x,
      chunk_y,
      geometry_type: definition.geometry_type,
      terrain_type: definition.terrain_type,
      definition: JSON.stringify(definition),
    }),
  );
  await db
    .insertInto("world_terrain")
    .values(rows)
    .onConflict((oc) =>
      oc.column("id").doUpdateSet((eb) => ({
        definition: eb.ref("excluded.definition"),
        terrain_type: eb.ref("excluded.terrain_type"),
        geometry_type: eb.ref("excluded.geometry_type"),
      })),
    )
    .execute();
}
