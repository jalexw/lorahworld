// chunk-tile.ts
//
// One biome_v2 chunk's terrain: a heightfield tile of its ground (the
// unbuilt ground with its camps' and totems' clearings levelled, the hills
// laid flat under any castle and low under any village, and a village's
// footprint shaped to its own ground — its square gravel and its roads
// dirt) under the sea's level of water — frozen over in the cold — surfaced with its
// biome's material, mixed along its borders with its neighbours' (their
// surfaces straggling over, the ice breaking up into floes and leads —
// see `biome-blend.ts`).

import {
  createHeightfieldTerrain,
  heightfieldCellGround,
  heightfieldGridStride,
  heightfieldMinHeight,
  HEIGHTFIELD_APRON,
} from "@/Terrain/heightfield";
import type { HeightfieldTerrainDefinition } from "@/Terrain";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import { isSmoothBiomeWaterFrozen, smoothBiomeSurfaceType, smoothChunkBiome } from "./biome";
import { smoothBiomeColumnMix } from "./biome-blend";
import { createBoundedMemo } from "./bounded-memo";
import { unbuiltGroundHeight } from "./unbuilt-ground";
import { fixedStructuresAround, levelClearings } from "./levelled-clearings";
import { castleHillScale, castlesAround } from "./castle-hills";
import { levelVillages, villagesAround } from "./village-levelling";
import { withVillageSurfaces } from "./village-surfaces";
import { SEA_LEVEL } from "./constants";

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
    const villages = villagesAround(seed, chunk_x, chunk_y, chunk_size);
    // The hills give way to castles, and partly to villages
    const castles = [...castlesAround(seed, chunk_x, chunk_y, chunk_size), ...villages];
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
    levelVillages(
      tile.heights,
      origin_x,
      origin_z,
      heightfieldGridStride(chunk_size),
      HEIGHTFIELD_APRON,
      villages,
    );
    tile.origin[1] = heightfieldMinHeight(tile);
    const mix = smoothBiomeColumnMix(
      seed,
      chunk_x,
      chunk_y,
      chunk_size,
      (i, j) => heightfieldCellGround(tile, i, j).min < SEA_LEVEL,
    );
    const surface_patches = withVillageSurfaces(mix.surface_patches, villages, origin_x, origin_z, chunk_size);
    if (surface_patches) {
      tile.surface_patches = surface_patches;
    }
    if (mix.frozen_exceptions && tile.water) {
      tile.water.frozen_exceptions = mix.frozen_exceptions;
    }
    return tile;
  });
}
