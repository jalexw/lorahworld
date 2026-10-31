// biome.ts
//
// A biome_v2 chunk's biome: biome_v1's (`chunkBiome`), except within the
// starting lands, where the sea and the shores the elevation field would
// put there have been raised into dry land (`unbuilt-ground.ts`) — those
// chunks take the biome their climate makes of inland lowland instead, so
// the spawn plaza sits in a meadow or a wood rather than on a sand bar —
// and what the biome makes of the chunk's tile: its surface, and whether
// its water is frozen.

import type { TerrainType } from "@/Terrain";
import {
  chunkBiome,
  chunkLandBiome,
  climateBandForTemperature,
  isAutumnalTemperature,
} from "../climate";
import { chunkTemperature } from "../noise-fields";
import { BIOME_DEFINITIONS, type BiomeId } from "../biome-registry";
import { createBoundedMemo } from "./bounded-memo";
import { distanceFromSpawnPlaza } from "./unbuilt-ground";
import { STARTING_LAND_RADIUS } from "./constants";

/** The biomes of the sea and its shores, which the starting lands replace. */
const SEA_AND_SHORE_BIOMES: ReadonlySet<BiomeId> = new Set<BiomeId>([
  "ocean",
  "frozen_ocean",
  "beach",
  "stony_shore",
]);

const biomes = createBoundedMemo<BiomeId>(16384);

export function smoothChunkBiome(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): BiomeId {
  return biomes.get(`${seed},${chunk_x},${chunk_y},${chunk_size}`, (): BiomeId => {
    const biome: BiomeId = chunkBiome(seed, chunk_x, chunk_y);
    if (!SEA_AND_SHORE_BIOMES.has(biome)) {
      return biome;
    }
    const distance = distanceFromSpawnPlaza(
      (chunk_x + 0.5) * chunk_size,
      (chunk_y + 0.5) * chunk_size,
      chunk_size,
    );
    // The whole reach of the starting lands, the slope back down into the
    // sea included: a shore left inland there would be a stripe of sand
    return distance <= STARTING_LAND_RADIUS ? chunkLandBiome(seed, chunk_x, chunk_y) : biome;
  });
}

/**
 * The ground material of a biome's tiles. The water biomes' tiles are
 * mostly sea bed (sand, which every submerged and shore column shows
 * anyway); land rising out of a frozen sea is snow.
 */
export function smoothBiomeSurfaceType(biome: BiomeId): TerrainType {
  if (biome === "ocean") {
    return "SAND";
  }
  if (biome === "frozen_ocean") {
    return "SNOW";
  }
  return BIOME_DEFINITIONS[biome].surface;
}

/**
 * Whether the water in a chunk is frozen: in the cold climate — the frozen
 * sea and its stony shores always, land everywhere but on the climate's
 * mild, autumnal fringe.
 */
export function isSmoothBiomeWaterFrozen(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): boolean {
  const temperature = chunkTemperature(seed, chunk_x, chunk_y);
  if (climateBandForTemperature(temperature) !== "cold") {
    return false;
  }
  const biome = smoothChunkBiome(seed, chunk_x, chunk_y, chunk_size);
  return biome === "frozen_ocean" || biome === "stony_shore" || !isAutumnalTemperature(temperature);
}
