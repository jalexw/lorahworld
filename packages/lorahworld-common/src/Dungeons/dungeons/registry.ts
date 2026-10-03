// registry.ts
//
// Every dungeon a rift can lead to. Adding one is a definition module beside
// these (and its id in `dungeonTypeIds`); its terrain generator is built
// from the definition and registered with the others automatically.

import {
  dungeonTypeIds,
  type DungeonTypeId,
  type IDungeonTypeDefinition,
} from "../DungeonType";
import OLD_CRYPT from "./old-crypt";
import CATACOMBS from "./catacombs";
import BARROW from "./barrow";
import SPIDER_WARREN from "./spider-warren";
import GOLEM_FORGE from "./golem-forge";
import DEMON_CASTLE from "./demon-castle";

export const DUNGEON_TYPES: Readonly<Record<DungeonTypeId, IDungeonTypeDefinition>> = {
  old_crypt: OLD_CRYPT,
  catacombs: CATACOMBS,
  barrow: BARROW,
  spider_warren: SPIDER_WARREN,
  golem_forge: GOLEM_FORGE,
  demon_castle: DEMON_CASTLE,
};

export function getDungeonTypeDefinition(
  dungeon_type_id: DungeonTypeId,
): IDungeonTypeDefinition {
  const definition: IDungeonTypeDefinition | undefined = DUNGEON_TYPES[dungeon_type_id];
  if (!definition) {
    throw new Error(`Unknown dungeon type: '${String(dungeon_type_id)}'`);
  }
  return definition;
}

export function listDungeonTypeDefinitions(): IDungeonTypeDefinition[] {
  return dungeonTypeIds.map((id) => getDungeonTypeDefinition(id));
}

/** The dungeon a terrain generator id builds, or null for any other generator. */
export function findDungeonTypeByTerrainGenerator(
  terrain_generator_id: string,
): IDungeonTypeDefinition | null {
  return (
    listDungeonTypeDefinitions().find(
      (definition) => definition.terrain_generator_id === terrain_generator_id,
    ) ?? null
  );
}
