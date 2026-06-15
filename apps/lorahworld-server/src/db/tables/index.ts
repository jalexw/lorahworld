import type { LorahworldWorldsTable } from "./worlds";
import type { LorahworldWorldTerrainTable } from "./world-terrain";
import type { UsernamesTable } from "./usernames";

export interface LorahworldServerDatabaseTables {
  worlds: LorahworldWorldsTable;
  world_terrain: LorahworldWorldTerrainTable;
  usernames: UsernamesTable;
}
