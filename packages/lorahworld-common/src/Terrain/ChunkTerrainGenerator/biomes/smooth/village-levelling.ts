// village-levelling.ts
//
// A village shapes the ground it stands on: across its footprint the
// biome_v2 ground is the village's own (`villageElevation` — level under
// each building, climbing with the land between them), and beyond it that
// ground's edge blends back into the land over VILLAGE_LEVEL_BLEND units
// (the hills have already partly given way — see `village-hills.ts`). A
// function of the world point and the villages alone, gathered from a
// tile's 3 × 3 chunk neighbourhood, so tiles agree along their borders.

import { getStructureDefinition, structureFootprint, type IStructurePlan } from "@/Structures";
import { villageElevation } from "@/Villages/village-elevation";
import type { IVillageRect } from "@/Villages/village-rect";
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
    // In one order whichever tile asks, so tiles between two villages agree
    return [...found.keys()].sort().map((key) => found.get(key)!);
  });
}

/**
 * How fully a village with this footprint shapes the vertex at world
 * (x, z): 1 on it (its cells span vertices min .. max + 1), falling
 * smoothly to 0 VILLAGE_LEVEL_BLEND units beyond.
 */
export function villageLevelWeight(footprint: IVillageRect, x: number, z: number): number {
  const dx = Math.max(footprint.min_x - x, 0, x - (footprint.max_x + 1));
  const dz = Math.max(footprint.min_z - z, 0, z - (footprint.max_z + 1));
  const t = Math.min(Math.max(1 - Math.hypot(dx, dz) / VILLAGE_LEVEL_BLEND, 0), 1);
  return t * t * (3 - 2 * t);
}

/** The blended height at a vertex: a village's own where it stands, else drawn towards each one near. */
function levelledHeight(
  height: number,
  x: number,
  z: number,
  grounds: readonly { footprint: IVillageRect; heightAt: (x: number, z: number) => number }[],
): number {
  let blended = height;
  for (const { footprint, heightAt } of grounds) {
    const weight = villageLevelWeight(footprint, x, z);
    if (weight >= 1) {
      return heightAt(x, z);
    }
    if (weight > 0) {
      blended += (heightAt(x, z) - blended) * weight;
    }
  }
  return blended;
}

/**
 * Shape the given villages' ground into a stored grid of heights whose
 * vertex (i, j) — apron included, from -1 — lies at world (origin_x + i,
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
  const grounds = plans.flatMap((plan) => {
    const definition = getStructureDefinition(plan.structure_id);
    if (definition.layout !== "village" || !plan.village) {
      return [];
    }
    const { centre_x, centre_z } = plan.village;
    const elevation = villageElevation(definition, plan.village);
    return [
      {
        footprint: structureFootprint(plan),
        heightAt: (x: number, z: number) => elevation.heightAt(x - centre_x, z - centre_z),
      },
    ];
  });
  if (grounds.length === 0) {
    return;
  }
  for (let index = 0; index < heights.length; index++) {
    const x = origin_x + (index % stride) - apron;
    const z = origin_z + Math.floor(index / stride) - apron;
    heights[index] = roundHeightfieldHeight(levelledHeight(heights[index]!, x, z, grounds));
  }
}
