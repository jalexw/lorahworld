import type { MobTypeDefinition } from "@lorahworld/common/Combat";
import {
  listBiomeDefinitions,
  type IBiomeDefinition,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { WikiStat } from "./wiki-stat-list";

/**
 * The biomes whose surface a ground-bound mob spawns on (the turkey's
 * fallen leaves carpet the autumn forests); null for a mob that spawns on
 * any ground.
 */
export function listBiomesMobSpawnsIn(
  definition: MobTypeDefinition,
): IBiomeDefinition[] | null {
  const ground = definition.spawn_terrain;
  if (!ground) {
    return null;
  }
  return listBiomeDefinitions().filter((biome) => ground.includes(biome.surface));
}

/** Where a ground-bound mob spawns, in biomes; null for one that spawns anywhere. */
export function describeMobSpawnGround(definition: MobTypeDefinition): WikiStat | null {
  const biomes = listBiomesMobSpawnsIn(definition);
  if (!biomes) {
    return null;
  }
  return {
    label: "Spawns in",
    value: biomes.map((biome) => biome.display_name).join(", "),
    hint: "Only ever rolled on the ground these biomes are carpeted with; there it competes with everything else that comes out",
  };
}
