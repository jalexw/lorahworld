import type { LorahworldWorldsTable } from "./worlds";
import type { LorahworldWorldTerrainTable } from "./world-terrain";
import type { CharactersTable } from "./characters";

export interface LorahworldServerDatabaseTables {
  worlds: LorahworldWorldsTable;
  world_terrain: LorahworldWorldTerrainTable;
  characters: CharactersTable;
}
