// village-levelling.ts
//
// A village stands on level ground: the biome_v2 ground under its whole
// footprint is levelled to the whole block of its floor, and slopes back
// to the land over VILLAGE_LEVEL_BLEND units beyond it (the hills have
// already given way to it, as to a castle — see `castle-hills.ts`). A
// function of the world point and the villages alone, gathered from a
// tile's 3 × 3 chunk neighbourhood, so tiles agree along their borders.

import { structureFootprint, type IStructurePlan } from "@/Structures";
import { roundHeightfieldHeight } from "@/Terrain/heightfield";
import { planStructuresOverlappingChunk } from "../structures";
import { createBoundedMemo } from "./bounded-memo";
import { smoothBiomeStructureGround } from "./structure-ground";
import { VILLAGE_LEVEL_BLEND } from "./constants";

const villages = createBoundedMemo<IStructurePlan[]>(256);

/** The villages whose footprint reaches into a chunk or any of its eight neighbours. */
export function villagesAround(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan[] {
  return villages.get(`${seed},${chunk_x},${chunk_y},${chunk_size}`, (): IStructurePlan[] => {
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
          if (plan.village !== undefined) {
            found.set(`${plan.structure_id}@${plan.anchor.join(",")}`, plan);
          }
        }
      }
    }
    return [...found.values()];
  });
}

/**
 * How fully a village levels the vertex at world (x, z): 1 on its
 * footprint (its cells span vertices min .. max + 1), falling smoothly to
 * 0 VILLAGE_LEVEL_BLEND units beyond.
 */
export function villageLevelWeight(plan: IStructurePlan, x: number, z: number): number {
  const footprint = structureFootprint(plan);
  const dx = Math.max(footprint.min_x - x, 0, x - (footprint.max_x + 1));
  const dz = Math.max(footprint.min_z - z, 0, z - (footprint.max_z + 1));
  const t = Math.min(Math.max(1 - Math.hypot(dx, dz) / VILLAGE_LEVEL_BLEND, 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * Level the given villages into a stored grid of heights whose vertex
 * (i, j) — apron included, from -1 — lies at world (origin_x + i,
 * origin_z + j).
 */
export function levelVillages(
  heights: number[],
  origin_x: number,
  origin_z: number,
  stride: number,
  apron: number,
  plans: readonly IStructurePlan[],
): void {
  for (const plan of plans) {
    const floor = plan.anchor[1];
    for (let index = 0; index < heights.length; index++) {
      const x = origin_x + (index % stride) - apron;
      const z = origin_z + Math.floor(index / stride) - apron;
      const weight = villageLevelWeight(plan, x, z);
      if (weight > 0) {
        const height = heights[index]!;
        heights[index] = roundHeightfieldHeight(height + (floor - height) * weight);
      }
    }
  }
}
