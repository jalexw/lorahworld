import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  createTerrainDefinitionSchema,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type { IWorldTerrainData } from "@lorahworld/common/TerrainMap";
import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { ILogger } from "@lorahworld/common/ILogger";
import { z } from "zod";

const terrainDefinitionSchema = createTerrainDefinitionSchema(z);

/**
 * Load every persisted terrain definition for a world into the in-memory
 * terrain map shape used by the game state. Rows that fail validation are
 * skipped (with a warning) so one bad row can't take the world down.
 */
export default async function loadWorldTerrain(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: string,
  logger?: ILogger,
): Promise<IWorldTerrainData> {
  const rows = await db
    .selectFrom("world_terrain")
    .select(["id", "chunk_x", "chunk_y", "definition"])
    .where("world_id", "=", world_id)
    .execute();

  const terrain: IWorldTerrainData = {
    terrains: {},
    chunks: {},
  };

  for (const row of rows) {
    // node-postgres parses jsonb columns to objects, but accept raw JSON
    // strings too in case the driver is configured differently.
    const rawDefinition: unknown =
      typeof row.definition === "string"
        ? JSON.parse(row.definition)
        : row.definition;
    const parsed = terrainDefinitionSchema.safeParse(rawDefinition);
    if (!parsed.success) {
      logger?.warn(
        `Skipping invalid terrain definition row '${row.id}' for world '${world_id}': ${parsed.error.message}`,
      );
      continue;
    }
    const definition: TerrainDefinition = parsed.data;
    if (definition.id !== row.id) {
      logger?.warn(
        `Terrain row '${row.id}' stores a definition with mismatched id '${definition.id}'; using the definition's id.`,
      );
    }
    terrain.terrains[definition.id] = definition;
    const chunk_id: ChunkId = `(${row.chunk_x},${row.chunk_y})`;
    const chunkTerrainIds = terrain.chunks[chunk_id];
    if (chunkTerrainIds) {
      chunkTerrainIds.push(definition.id);
    } else {
      terrain.chunks[chunk_id] = [definition.id];
    }
  }

  return terrain;
}
