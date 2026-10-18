// castle-sites.ts
//
// The biome generator's side of planning an abandoned castle: the view of
// the ground a castle's planner (`@/Structures` `planCastleSite`) needs —
// which chunks it may stand on and how high each one lies — read from the
// same pure ground descriptions every chunk is generated from (see
// `chunk-ground.ts`), so a site is decided without generating a single
// chunk.

import {
  planCastleSite,
  type ICastleSiteChunk,
  type ICastleStructureDefinition,
  type IStructurePlan,
  type TCastleSiteGround,
} from "@/Structures";
import {
  terracedBiomeStructureGround,
  type IBiomeStructureGround,
} from "./chunk-ground";

export { chunkDistanceFromSpawn } from "./spawn-distance";

/**
 * The ground as a castle sees it: a chunk may be built on when it is land,
 * off the spawn plaza and at least `spawn_exclusion_chunk_radius` chunks
 * from spawn; its base is where its ground is lowest and its top where it
 * is highest.
 */
export function biomeCastleSiteGround(
  seed: number,
  chunk_size: number,
  spawn_exclusion_chunk_radius: number,
  ground: IBiomeStructureGround = terracedBiomeStructureGround,
): TCastleSiteGround {
  return (chunk_x: number, chunk_y: number): ICastleSiteChunk =>
    ground.castleSiteChunk(seed, chunk_x, chunk_y, chunk_size, spawn_exclusion_chunk_radius);
}

/** The castle a chunk would build, footprint starting in it, on biome ground. */
export function planBiomeCastleSite(
  definition: ICastleStructureDefinition,
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: IBiomeStructureGround = terracedBiomeStructureGround,
): IStructurePlan | null {
  return planCastleSite(
    definition,
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    biomeCastleSiteGround(seed, chunk_size, definition.spawn_exclusion_chunk_radius, ground),
  );
}
