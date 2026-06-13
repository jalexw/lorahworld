import type {
  ColumnType,
  Insertable,
  JSONColumnType,
  Selectable,
  Updateable,
} from "@schemavaults/dbh";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";

/**
 * One row per terrain definition (a flat tile, ramp, or cliff face), keyed to
 * the world and chunk it was generated for so chunk ranges can be loaded with
 * a simple (world_id, chunk_x, chunk_y) lookup.
 */
export interface LorahworldWorldTerrainTable {
  /** Terrain definition UUID (matches definition.id) */
  id: string;
  world_id: string;
  chunk_x: number;
  chunk_y: number;
  /** Denormalized from the definition for queryability */
  geometry_type: string;
  /** Denormalized from the definition for queryability */
  terrain_type: string;
  /** The full TerrainDefinition document */
  definition: JSONColumnType<TerrainDefinition>;
  created_at: ColumnType<Date, string | undefined, never>;
}

export type WorldTerrainTableRow = Selectable<LorahworldWorldTerrainTable>;
export type NewWorldTerrainTableRow = Insertable<LorahworldWorldTerrainTable>;
export type WorldTerrainTableRowUpdate =
  Updateable<LorahworldWorldTerrainTable>;
