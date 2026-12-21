// structure-blocks.ts
//
// From a structure plan (which structure, where) to the voxel blocks the
// generator emits for it, and the clearing the structure keeps around
// itself. Pure functions of the registry, shared by the generator and the
// tests that pin every structure inside its own clearing. A fixed
// structure's clearing is the `clear_radius` square round its anchor; a
// castle's is its whole footprint (see `castle/`); a village's is its
// footprint too, though grass and flowers still grow between its houses
// (see `@/Villages`).

import type { WorldBlockDefinition } from "@/Blocks/Block";
import { createWorldBlock } from "@/Blocks/Block";
import type { IStructurePlan } from "./StructureType";
import { getStructureDefinition } from "./structures/registry";
import { abandonedCastleBlocks, abandonedCastleBlocksInChunk } from "./castle/castle-blocks";
import { isCellInCastleSite } from "./castle/castle-site";
import { villageBlocks, villageBlocksInChunk } from "@/Villages/village-blocks";
import { villageSiteFootprint } from "@/Villages/village-site";
import { isCellInVillageClearing, isCellKeptBareByVillage } from "@/Villages/village-ground";

/** The blocks a planned structure is built of, in world lattice cells. */
export function structureBlocks(plan: IStructurePlan): WorldBlockDefinition[] {
  const definition = getStructureDefinition(plan.structure_id);
  if (definition.layout === "castle") {
    return abandonedCastleBlocks(definition, plan);
  }
  if (definition.layout === "village") {
    return plan.village ? villageBlocks(definition, plan.village) : [];
  }
  const [ax, ay, az] = plan.anchor;
  return definition.blocks.map(({ offset, block_type }) =>
    createWorldBlock(block_type, [ax + offset[0], ay + offset[1], az + offset[2]]),
  );
}

/** The blocks of a planned structure that lie in one chunk. */
export function structureBlocksInChunk(
  plan: IStructurePlan,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): WorldBlockDefinition[] {
  const definition = getStructureDefinition(plan.structure_id);
  if (definition.layout === "castle") {
    return abandonedCastleBlocksInChunk(definition, plan, chunk_x, chunk_y);
  }
  if (definition.layout === "village") {
    return plan.village ? villageBlocksInChunk(definition, plan.village, chunk_x, chunk_y, chunk_size) : [];
  }
  return structureBlocks(plan).filter(
    ({ position: [x, , z] }) =>
      Math.floor(x / chunk_size) === chunk_x && Math.floor(z / chunk_size) === chunk_y,
  );
}

/**
 * The cells (x / z, inclusive) a planned structure owns: its clearing's
 * square, or a castle's footprint.
 */
export function structureFootprint(plan: IStructurePlan): {
  min_x: number;
  min_z: number;
  max_x: number;
  max_z: number;
} {
  const definition = getStructureDefinition(plan.structure_id);
  if (definition.layout === "village" && plan.village) {
    return villageSiteFootprint(definition, plan.village);
  }
  if (definition.layout === "castle" && plan.site) {
    const { site } = plan;
    return {
      min_x: site.min_x,
      min_z: site.min_z,
      max_x: site.min_x + site.size_x - 1,
      max_z: site.min_z + site.size_z - 1,
    };
  }
  const radius: number = definition.layout === "fixed" ? definition.clear_radius : 0;
  return {
    min_x: plan.anchor[0] - radius,
    min_z: plan.anchor[2] - radius,
    max_x: plan.anchor[0] + radius,
    max_z: plan.anchor[2] + radius,
  };
}

/**
 * Whether a ground cell (by its x / z) lies inside a planned structure's
 * clearing — the square of `clear_radius` cells around its anchor that the
 * generator keeps free of trees and decorations, a castle's footprint, or
 * the ground a village builds on (less than its footprint: the woods come
 * back between the two).
 */
export function isCellInStructureClearing(
  plan: IStructurePlan,
  x: number,
  z: number,
): boolean {
  const definition = getStructureDefinition(plan.structure_id);
  if (definition.layout === "castle") {
    return plan.site !== undefined && isCellInCastleSite(plan.site, x, z);
  }
  if (definition.layout === "village") {
    return plan.village !== undefined && isCellInVillageClearing(definition, plan.village, x, z);
  }
  return (
    Math.abs(x - plan.anchor[0]) <= definition.clear_radius &&
    Math.abs(z - plan.anchor[2]) <= definition.clear_radius
  );
}

/**
 * Whether nothing may grow on a ground cell of a structure (no grass, no
 * flower): its whole clearing — but in a village, only its square, roads,
 * buildings and lamp posts, so wildflowers grow between its houses.
 */
export function isCellKeptBareByStructure(plan: IStructurePlan, x: number, z: number): boolean {
  const definition = getStructureDefinition(plan.structure_id);
  if (definition.layout === "village") {
    return plan.village !== undefined && isCellKeptBareByVillage(definition, plan.village, x, z);
  }
  return isCellInStructureClearing(plan, x, z);
}

/** Whether a structure spans chunks (a castle, a village): it keeps its footprint clear of canopies too. */
export function isMultiChunkStructure(plan: IStructurePlan): boolean {
  return plan.site !== undefined || plan.village !== undefined;
}

/** Whether a ground cell lies inside any of the given structures' clearings. */
export function isCellInAnyStructureClearing(
  plans: readonly IStructurePlan[],
  x: number,
  z: number,
): boolean {
  return plans.some((plan) => isCellInStructureClearing(plan, x, z));
}
