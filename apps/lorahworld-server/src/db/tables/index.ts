import type { LorahworldWorldsTable } from "./worlds";
import type { LorahworldWorldTerrainTable } from "./world-terrain";
import type { CharactersTable } from "./characters";
import type { AdminsTable } from "./admins";

export interface LorahworldServerDatabaseTables {
  worlds: LorahworldWorldsTable;
  world_terrain: LorahworldWorldTerrainTable;
  characters: CharactersTable;
  admins: AdminsTable;
}
