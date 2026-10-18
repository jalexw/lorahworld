// chunk-tile.ts
//
// One biome_v2 chunk's terrain: a heightfield tile of its ground (the
// unbuilt ground with its camps' and totems' clearings levelled, and the
// hills laid flat under any castle) under the
// sea's level of water — frozen over in the cold — surfaced with its
// biome's material.

import {
  createHeightfieldTerrain,
  heightfieldGridStride,
  heightfieldMinHeight,
  HEIGHTFIELD_APRON,
} from "@/Terrain/heightfield";
import type { HeightfieldTerrainDefinition, TerrainType } from "@/Terrain";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import { climateBandForTemperature, isAutumnalTemperature } from "../climate";
import { smoothChunkBiome } from "./biome";
import { chunkTemperature } from "../noise-fields";
import { BIOME_DEFINITIONS, type BiomeId } from "../biome-registry";
import { createBoundedMemo } from "./bounded-memo";
import { unbuiltGroundHeight } from "./unbuilt-ground";
import { fixedStructuresAround, levelClearings } from "./levelled-clearings";
import { castleHillScale, castlesAround } from "./castle-hills";
import { SEA_LEVEL } from "./constants";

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

const tiles = createBoundedMemo<HeightfieldTerrainDefinition>(256);

/**
 * A chunk's tile, with a placeholder id (pure in the seed and chunk, so
 * the planners can read a chunk's ground without generating it).
 */
export function describeSmoothBiomeChunkTile(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): HeightfieldTerrainDefinition {
  return tiles.get(`${seed},${chunk_x},${chunk_y},${chunk_size}`, (): HeightfieldTerrainDefinition => {
    const origin_x = chunk_x * chunk_size;
    const origin_z = chunk_y * chunk_size;
    const castles = castlesAround(seed, chunk_x, chunk_y, chunk_size);
    const tile = createHeightfieldTerrain({
      id: BLANK_EXAMPLE_UUID,
      terrain_type: smoothBiomeSurfaceType(smoothChunkBiome(seed, chunk_x, chunk_y, chunk_size)),
      origin_x,
      origin_z,
      width: chunk_size,
      length: chunk_size,
      heightAt: (x, z) =>
        unbuiltGroundHeight(
          seed,
          x,
          z,
          chunk_size,
          castles.length > 0 ? castleHillScale(castles, x, z) : 1,
        ),
      water: {
        level: SEA_LEVEL,
        frozen: isSmoothBiomeWaterFrozen(seed, chunk_x, chunk_y, chunk_size),
      },
    });
    levelClearings(
      tile.heights,
      origin_x,
      origin_z,
      heightfieldGridStride(chunk_size),
      HEIGHTFIELD_APRON,
      fixedStructuresAround(seed, chunk_x, chunk_y, chunk_size),
    );
    tile.origin[1] = heightfieldMinHeight(tile);
    return tile;
  });
}
