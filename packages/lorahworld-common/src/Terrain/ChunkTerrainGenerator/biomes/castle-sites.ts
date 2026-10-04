// castle-sites.ts
//
// The biome generator's side of planning an abandoned castle: the view of
// the ground a castle's planner (`@/Structures` `planCastleSite`) needs —
// which chunks it may stand on and how high each one lies — read from the
// same pure surface descriptions every chunk is generated from, so a site
// is decided without generating a single chunk.

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import {
  planCastleSite,
  type ICastleSiteChunk,
  type ICastleStructureDefinition,
  type IStructurePlan,
  type TCastleSiteGround,
} from "@/Structures";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { chunkBiome } from "./climate";
import { BIOME_DEFINITIONS } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";

/** How far (in chunks) a chunk lies from the world spawn, as the crow flies. */
export function chunkDistanceFromSpawn(chunk_x: number, chunk_y: number): number {
  return Math.hypot(chunk_x, chunk_y);
}

/**
 * The ground as a castle sees it: a chunk may be built on when it is land,
 * off the spawn plaza and at least `spawn_exclusion_chunk_radius` chunks
 * from spawn; its base is where its surface starts and its top where a
 * ramp ends.
 */
export function biomeCastleSiteGround(
  seed: number,
  chunk_size: number,
  spawn_exclusion_chunk_radius: number,
): TCastleSiteGround {
  return (chunk_x: number, chunk_y: number): ICastleSiteChunk => {
    const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
    const base: number = surface.origin[1];
    const top: number = base + ("rise" in surface ? surface.rise : 0);
    return {
      buildable:
        !BIOME_DEFINITIONS[chunkBiome(seed, chunk_x, chunk_y)].is_water &&
        !isSpawnPlazaChunk(chunk_x, chunk_y) &&
        chunkDistanceFromSpawn(chunk_x, chunk_y) >= spawn_exclusion_chunk_radius,
      base_cell_y: blockCellIndexAtSurface(base),
      top_cell_y: blockCellIndexAtSurface(top),
    };
  };
}

/** The castle a chunk would build, footprint starting in it, on biome ground. */
export function planBiomeCastleSite(
  definition: ICastleStructureDefinition,
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan | null {
  return planCastleSite(
    definition,
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    biomeCastleSiteGround(seed, chunk_size, definition.spawn_exclusion_chunk_radius),
  );
}
