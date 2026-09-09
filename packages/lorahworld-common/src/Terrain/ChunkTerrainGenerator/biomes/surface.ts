// surface.ts
//
// The walkable surface (flat tile or ramp) of a biome chunk.

import {
  oppositeTerrainDirection,
  TERRAIN_DIRECTIONS,
  type SurfaceTerrainDefinition,
  type TerrainDirection,
} from "@/Terrain/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_DEFINITIONS } from "./biome-registry";
import type { IBiomeNoiseTuning } from "./noise-tuning";

// Surface descriptors carry a placeholder id so they can be evaluated
// geometrically before a real unique id is assigned.
const PLACEHOLDER_TERRAIN_ID = BLANK_EXAMPLE_UUID;

/**
 * The walkable surface (flat or ramp) of a chunk, with a placeholder id.
 * Pure function of the seed, chunk coordinates and noise tuning, so
 * neighbouring chunks can be described without generating them. Ramp logic matches the hills
 * generator: exactly one unambiguous climb of 1-2 levels becomes a ramp;
 * everything else stays flat and is sealed with layered cliff faces.
 */
export function describeBiomeChunkSurface(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  tuning: IBiomeNoiseTuning,
): SurfaceTerrainDefinition {
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y, tuning);
  const biome = BIOME_DEFINITIONS[chunkBiome(seed, chunk_x, chunk_y, tuning)];
  const terrain_type = biome.surface;
  const base = {
    type: "terrain",
    id: PLACEHOLDER_TERRAIN_ID,
    width: chunk_size,
    length: chunk_size,
    origin: [
      chunk_x * chunk_size,
      level * TERRAIN_HEIGHT_STEP,
      chunk_y * chunk_size,
    ] as [number, number, number],
  } as const;

  if (biome.is_water) {
    return { ...base, geometry_type: "flat", terrain_type };
  }

  // The spawn plaza must stay level ground even when bordered by hills
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return { ...base, geometry_type: "flat", terrain_type };
  }

  const neighbourLevels: Record<TerrainDirection, number> = {
    north: biomeChunkHeightLevel(seed, chunk_x, chunk_y - 1, tuning),
    south: biomeChunkHeightLevel(seed, chunk_x, chunk_y + 1, tuning),
    east: biomeChunkHeightLevel(seed, chunk_x + 1, chunk_y, tuning),
    west: biomeChunkHeightLevel(seed, chunk_x - 1, chunk_y, tuning),
  };

  const rampDirections = TERRAIN_DIRECTIONS.filter((direction): boolean => {
    const rise = neighbourLevels[direction] - level;
    return (
      (rise === 1 || rise === 2) &&
      neighbourLevels[oppositeTerrainDirection(direction)] <= level
    );
  });

  if (rampDirections.length === 1) {
    const ascending: TerrainDirection = rampDirections[0]!;
    const riseLevels = neighbourLevels[ascending] - level;
    return {
      ...base,
      geometry_type: riseLevels === 1 ? "shallow_ramp" : "steep_ramp",
      terrain_type,
      ascending,
      rise: riseLevels * TERRAIN_HEIGHT_STEP,
    };
  }

  return { ...base, geometry_type: "flat", terrain_type };
}
