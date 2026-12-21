// village-land.ts
//
// The biome_v2 land a village is planned on: the unbuilt ground with its
// hills at the share of their height a village leaves them
// (`village-hills.ts`) — exactly the ground its
// tiles have before `village-levelling.ts` shapes them — dry, gentle, and
// clear of the sea and the starting lands. The spawn town stands on the
// plaza and reaches out over the starting lands round it.

import type { IVillageRollingLand } from "@/Villages/village-land";
import { VILLAGE_CLEARING_MARGIN, type ISpawnTownGround } from "@/Villages/village-site";
import { SPAWN_PLAZA_CHUNK_RADIUS, isSpawnPlazaChunk } from "../../hills-terrain-generator";
import { BIOME_DEFINITIONS } from "../biome-registry";
import { chunkDistanceFromSpawn } from "../spawn-distance";
import { smoothChunkBiome } from "./biome";
import { villageHillScale } from "./village-hills";
import { spawnPlazaHeight, unbuiltGroundHeight } from "./unbuilt-ground";
import {
  SEA_LEVEL,
  SPAWN_PLAZA_MIN_HEIGHT,
  STARTING_LAND_FADE,
  STARTING_LAND_RADIUS,
  STRUCTURE_MIN_HEIGHT_ABOVE_WATER,
  VILLAGE_MAX_RISE,
  VILLAGE_MAX_STEP_RISE,
} from "./constants";

/** The land as a rolled village's planner sees it. */
export function smoothVillageLand(
  seed: number,
  chunk_size: number,
  spawn_exclusion_chunk_radius: number,
): IVillageRollingLand {
  return {
    kind: "rolling",
    isBuildable: (chunk_x, chunk_y) =>
      chunkDistanceFromSpawn(chunk_x, chunk_y) >= spawn_exclusion_chunk_radius &&
      !isSpawnPlazaChunk(chunk_x, chunk_y) &&
      !BIOME_DEFINITIONS[smoothChunkBiome(seed, chunk_x, chunk_y, chunk_size)].is_water,
    heightAt: (x, z, footprint) =>
      unbuiltGroundHeight(seed, x, z, chunk_size, villageHillScale(footprint, x, z)),
    min_height: SEA_LEVEL + STRUCTURE_MIN_HEIGHT_ABOVE_WATER,
    max_rise: VILLAGE_MAX_RISE,
    max_step_rise: VILLAGE_MAX_STEP_RISE,
  };
}

/**
 * The ground of the spawn town: its square at the plaza's height, and
 * beyond the plaza the starting lands as far as they are sure to stand out
 * of the sea — never lower than the plaza ever lies, so its lanes do not
 * run out onto a beach.
 */
export function smoothSpawnTownGround(seed: number, chunk_size: number): ISpawnTownGround {
  return {
    floor_y: spawnPlazaHeight(seed, chunk_size),
    max_extent:
      SPAWN_PLAZA_CHUNK_RADIUS * chunk_size +
      (STARTING_LAND_RADIUS - STARTING_LAND_FADE) -
      VILLAGE_CLEARING_MARGIN,
    heightAt: (x, z, footprint) =>
      Math.max(
        unbuiltGroundHeight(seed, x, z, chunk_size, villageHillScale(footprint, x, z)),
        SPAWN_PLAZA_MIN_HEIGHT,
      ),
  };
}
