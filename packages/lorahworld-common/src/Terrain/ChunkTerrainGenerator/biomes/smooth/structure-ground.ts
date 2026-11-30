// structure-ground.ts
//
// The biome_v2 ground as the structure planner sees it: the unbuilt
// ground's extent over each chunk decides where a camp or a totem may be
// raised (dry, and gentle enough to level) and how a castle sees each
// chunk under its footprint (from its lowest ground to its highest — the
// plinth makes up the difference — over the land without its hills,
// which give way to a castle).

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import { isSpawnPlazaChunk } from "../../hills-terrain-generator";
import { smoothChunkBiome } from "./biome";
import { BIOME_DEFINITIONS } from "../biome-registry";
import { chunkDistanceFromSpawn } from "../spawn-distance";
import type { IBiomeStructureGround } from "../chunk-ground";
import { createBoundedMemo } from "./bounded-memo";
import { spawnPlazaHeight, unbuiltGroundHeight } from "./unbuilt-ground";
import {
  FIXED_STRUCTURE_MAX_RISE,
  SEA_LEVEL,
  STRUCTURE_MIN_HEIGHT_ABOVE_WATER,
  VILLAGE_MAX_RISE,
} from "./constants";

export interface IGroundExtent {
  min: number;
  max: number;
}

const extents = createBoundedMemo<IGroundExtent>(8192);

/**
 * The lowest and highest unbuilt ground over a chunk's vertices — with its
 * hills, or (`hills` false) as a castle would level it, without them.
 */
export function chunkUnbuiltGroundExtent(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  hills: boolean = true,
): IGroundExtent {
  return extents.get(`${seed},${chunk_x},${chunk_y},${chunk_size},${hills}`, (): IGroundExtent => {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (let j = 0; j <= chunk_size; j++) {
      for (let i = 0; i <= chunk_size; i++) {
        const height = unbuiltGroundHeight(
          seed,
          chunk_x * chunk_size + i,
          chunk_y * chunk_size + j,
          chunk_size,
          hills ? 1 : 0,
        );
        min = Math.min(min, height);
        max = Math.max(max, height);
      }
    }
    return { min, max };
  });
}

function isHighAndDry(extent: IGroundExtent): boolean {
  return extent.min >= SEA_LEVEL + STRUCTURE_MIN_HEIGHT_ABOVE_WATER;
}

export const smoothBiomeStructureGround: IBiomeStructureGround = {
  biome: smoothChunkBiome,
  holdsFixedStructure(seed, chunk_x, chunk_y, chunk_size) {
    const extent = chunkUnbuiltGroundExtent(seed, chunk_x, chunk_y, chunk_size);
    return isHighAndDry(extent) && extent.max - extent.min <= FIXED_STRUCTURE_MAX_RISE;
  },
  fixedStructureCellY(seed, _chunk_x, _chunk_y, chunk_size, anchor_x, anchor_z) {
    // The clearing is levelled to a whole block at the anchor's own height
    return Math.round(unbuiltGroundHeight(seed, anchor_x + 0.5, anchor_z + 0.5, chunk_size));
  },
  castleSiteChunk(seed, chunk_x, chunk_y, chunk_size, spawn_exclusion_chunk_radius) {
    // The hills give way to a castle (`castle-hills.ts`): it is judged on,
    // and stands on, the land without them
    const extent = chunkUnbuiltGroundExtent(seed, chunk_x, chunk_y, chunk_size, false);
    return {
      buildable:
        !BIOME_DEFINITIONS[smoothChunkBiome(seed, chunk_x, chunk_y, chunk_size)].is_water &&
        !isSpawnPlazaChunk(chunk_x, chunk_y) &&
        chunkDistanceFromSpawn(chunk_x, chunk_y) >= spawn_exclusion_chunk_radius &&
        isHighAndDry(extent),
      base_cell_y: blockCellIndexAtSurface(extent.min),
      top_cell_y: blockCellIndexAtSurface(extent.max),
    };
  },
  // A village's ground is levelled flat for it (`village-levelling.ts`),
  // over the land without its hills, like a castle's
  village_max_rise: VILLAGE_MAX_RISE,
  spawnTownFloorY: (seed, chunk_size) => spawnPlazaHeight(seed, chunk_size),
};
