// structure-blocks.ts
//
// From a structure plan (which structure, where) to the voxel blocks the
// generator emits for it, and the clearing the structure keeps around
// itself. Pure functions of the registry, shared by the generator and the
// tests that pin every structure inside its own clearing.

import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import type { IStructurePlan } from "./StructureType";
import { getStructureDefinition } from "./structures/registry";

/** The blocks a planned structure is built of, in world lattice cells. */
export function structureBlocks(plan: IStructurePlan): WorldBlockDefinition[] {
  const [ax, ay, az] = plan.anchor;
  return getStructureDefinition(plan.structure_id).blocks.map(
    ({ offset, block_type }) =>
      createWorldBlock(block_type, [
        ax + offset[0],
        ay + offset[1],
        az + offset[2],
      ]),
  );
}

/**
 * Whether a ground cell (by its x / z) lies inside a planned structure's
 * clearing — the square of `clear_radius` cells around its anchor that the
 * generator keeps free of trees and decorations.
 */
export function isCellInStructureClearing(
  plan: IStructurePlan,
  x: number,
  z: number,
): boolean {
  const { clear_radius } = getStructureDefinition(plan.structure_id);
  return (
    Math.abs(x - plan.anchor[0]) <= clear_radius &&
    Math.abs(z - plan.anchor[2]) <= clear_radius
  );
}

/** Whether a ground cell lies inside any of the given structures' clearings. */
export function isCellInAnyStructureClearing(
  plans: readonly IStructurePlan[],
  x: number,
  z: number,
): boolean {
  return plans.some((plan) => isCellInStructureClearing(plan, x, z));
}
