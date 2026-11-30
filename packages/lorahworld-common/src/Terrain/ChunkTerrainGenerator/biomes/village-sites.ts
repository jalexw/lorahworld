// village-sites.ts
//
// The biome generators' side of planning villages: a rolled village sees
// each chunk under its footprint as a castle does (land, outside its spawn
// exclusion, from its lowest ground to its highest) and is kept where that
// ground rises no more than the ground lets a village level (`chunk-ground`'s
// `village_max_rise`); the spawn town stands at the spawn plaza's level.

import {
  getStructureDefinition,
  type IStructurePlan,
  type IVillageStructureDefinition,
} from "@/Structures";
import { planSpawnTown, planVillageSite } from "@/Villages/village-site";
import type { IBiomeStructureGround } from "./chunk-ground";
import { biomeCastleSiteGround } from "./castle-sites";

/** The village a chunk would build, footprint starting in it, on biome ground. */
export function planBiomeVillageSite(
  definition: IVillageStructureDefinition,
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: IBiomeStructureGround,
): IStructurePlan | null {
  return planVillageSite(
    definition,
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    biomeCastleSiteGround(seed, chunk_size, definition.spawn_exclusion_chunk_radius, ground),
    ground.village_max_rise,
  );
}

/** The spawn town of a biome world. */
export function planBiomeSpawnTown(
  seed: number,
  chunk_size: number,
  ground: IBiomeStructureGround,
): IStructurePlan {
  const town = getStructureDefinition("town");
  if (town.layout !== "village") {
    throw new Error("The town is not laid out as a village");
  }
  return planSpawnTown(town, seed, ground.spawnTownFloorY(seed, chunk_size));
}
