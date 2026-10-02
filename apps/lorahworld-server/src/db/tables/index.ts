import type { LorahworldWorldsTable } from "./worlds";
import type { LorahworldWorldTerrainTable } from "./world-terrain";
import type { LorahworldWorldBlocksTable } from "./world-blocks";
import type { CharactersTable } from "./characters";
import type { CharacterStatesTable } from "./character-states";
import type { AdminsTable } from "./admins";
import type { WorldDungeonsTable } from "./world-dungeons";

export interface LorahworldServerDatabaseTables {
  worlds: LorahworldWorldsTable;
  world_terrain: LorahworldWorldTerrainTable;
  world_blocks: LorahworldWorldBlocksTable;
  characters: CharactersTable;
  character_states: CharacterStatesTable;
  admins: AdminsTable;
  world_dungeons: WorldDungeonsTable;
}
