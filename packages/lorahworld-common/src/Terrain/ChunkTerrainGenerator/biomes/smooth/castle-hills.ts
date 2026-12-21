// castle-hills.ts
//
// The hills give way to a castle, and partly to a village. A castle's site
// is judged on the land without its hills (`structure-ground.ts`) — a
// plinth only makes up a couple of levels, which hill country never offers
// across a castle's whole footprint — so every tile lays the hills flat
// across the footprint of each castle near it, and a little way beyond,
// before letting them rise again: the ground under a castle is exactly the
// ground it was judged on. Under a village they keep part of their height,
// for its streets to climb (`village-hills.ts`). A function of the world
// point and the castles and villages alone, gathered from a tile's 3 × 3
// chunk neighbourhood, so tiles agree along their borders.

import { structureFootprint, type IStructurePlan } from "@/Structures";
import { planStructuresOverlappingChunk } from "../structures";
import { createBoundedMemo } from "./bounded-memo";
import { smoothBiomeStructureGround } from "./structure-ground";
import { villageHillScale } from "./village-hills";
import { CASTLE_HILL_FADE, CASTLE_HILL_MARGIN } from "./constants";

const castles = createBoundedMemo<IStructurePlan[]>(256);

/** The castles whose footprint reaches into a chunk or any of its eight neighbours. */
export function castlesAround(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan[] {
  return castles.get(`${seed},${chunk_x},${chunk_y},${chunk_size}`, (): IStructurePlan[] => {
    const found = new Map<string, IStructurePlan>();
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (const plan of planStructuresOverlappingChunk(
          seed,
          chunk_x + dx,
          chunk_y + dy,
          chunk_size,
          smoothBiomeStructureGround,
        )) {
          if (plan.site !== undefined) {
            found.set(plan.anchor.join(","), plan);
          }
        }
      }
    }
    return [...found.values()];
  });
}

/**
 * How much of the hills' height remains at world (x, z) among the given
 * castles and villages: 0 on a castle's footprint and CASTLE_HILL_MARGIN
 * beyond it, rising back to 1 over the next CASTLE_HILL_FADE world units;
 * round a village, `villageHillScale`.
 */
export function castleHillScale(plans: readonly IStructurePlan[], x: number, z: number): number {
  let scale = 1;
  for (const plan of plans) {
    const footprint = structureFootprint(plan);
    if (plan.village) {
      scale = Math.min(scale, villageHillScale(footprint, x, z));
      continue;
    }
    // The footprint's cells span vertices min .. max + 1
    const dx = Math.max(footprint.min_x - x, 0, x - (footprint.max_x + 1));
    const dz = Math.max(footprint.min_z - z, 0, z - (footprint.max_z + 1));
    const beyond = Math.max(dx, dz) - CASTLE_HILL_MARGIN;
    const remaining = Math.min(Math.max(beyond / CASTLE_HILL_FADE, 0), 1);
    scale = Math.min(scale, remaining * remaining * (3 - 2 * remaining));
  }
  return scale;
}
