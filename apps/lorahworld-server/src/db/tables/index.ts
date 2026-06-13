import type { LorahworldWorldsTable } from "./worlds";
import type { LorahworldWorldTerrainTable } from "./world-terrain";

export interface LorahworldServerDatabaseTables {
  worlds: LorahworldWorldsTable;
  world_terrain: LorahworldWorldTerrainTable;
}
