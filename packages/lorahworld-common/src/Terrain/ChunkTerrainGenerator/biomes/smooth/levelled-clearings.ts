// levelled-clearings.ts
//
// A camp or a totem stands on level ground: the biome_v2 ground under its
// whole clearing is levelled to the whole block its anchor stands at, and
// slopes back to the natural ground over STRUCTURE_LEVEL_BLEND units
// beyond it — which may reach a little way into the neighbouring chunk. The
// levelling is a function of the world point and the structure alone, and
// every tile levels its vertices (its own, and its apron's) by the
// structures of its whole 3 × 3 neighbourhood, so tiles agree along their
// borders as they agree on the natural ground.

import { getStructureDefinition, type IStructurePlan } from "@/Structures";
import { roundHeightfieldHeight } from "@/Terrain/heightfield";
import { planChunkStructures } from "../structures";
import { smoothBiomeStructureGround } from "./structure-ground";
import { STRUCTURE_LEVEL_BLEND } from "./constants";

/** The fixed structures (camps, totems) of a chunk and its eight neighbours. */
export function fixedStructuresAround(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan[] {
  const plans: IStructurePlan[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (const plan of planChunkStructures(
        seed,
        chunk_x + dx,
        chunk_y + dy,
        chunk_size,
        smoothBiomeStructureGround,
      )) {
        if (getStructureDefinition(plan.structure_id).layout === "fixed") {
          plans.push(plan);
        }
      }
    }
  }
  return plans;
}

/**
 * How fully a structure levels the vertex at world (x, z): 1 anywhere on
 * its clearing (its edge included), falling linearly to 0
 * STRUCTURE_LEVEL_BLEND units beyond.
 */
export function clearingLevelWeight(plan: IStructurePlan, x: number, z: number): number {
  const definition = getStructureDefinition(plan.structure_id);
  const radius: number = definition.layout === "fixed" ? definition.clear_radius : 0;
  const distance = Math.max(
    Math.abs(x - (plan.anchor[0] + 0.5)),
    Math.abs(z - (plan.anchor[2] + 0.5)),
  );
  const beyond = distance - (radius + 0.5);
  return Math.min(Math.max(1 - beyond / STRUCTURE_LEVEL_BLEND, 0), 1);
}

/**
 * Level the clearings of the given structures into a stored grid of
 * heights whose vertex (i, j) — apron included, from -1 — lies at world
 * (origin_x + i, origin_z + j).
 */
export function levelClearings(
  heights: number[],
  origin_x: number,
  origin_z: number,
  stride: number,
  apron: number,
  plans: readonly IStructurePlan[],
): void {
  if (plans.length === 0) {
    return;
  }
  for (let index = 0; index < heights.length; index++) {
    const x = origin_x + (index % stride) - apron;
    const z = origin_z + Math.floor(index / stride) - apron;
    for (const plan of plans) {
      const weight = clearingLevelWeight(plan, x, z);
      if (weight > 0) {
        const height = heights[index]!;
        heights[index] = roundHeightfieldHeight(height + (plan.anchor[1] - height) * weight);
      }
    }
  }
}
