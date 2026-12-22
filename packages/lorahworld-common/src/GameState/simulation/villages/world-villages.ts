// world-villages.ts
//
// The villages of a world near a point, from its terrain generator's plans
// (pure in the world's seed: nothing is read back from the blocks) — the
// rolled villages and the spawn town alike. A world whose generator plans
// no structures (a flat or test world, a dungeon, the tutorial vale) has
// none.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import {
  isKnownTerrainGeneratorId,
  resolveTerrainGenerator,
} from "@/Terrain/ChunkTerrainGenerator";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import ChunkCoordinates from "@/ChunkCoordinates";
import { getStructureDefinition, structureFootprint, type IStructurePlan } from "@/Structures";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageClearing, villageMaxReach } from "@/Villages/village-site";
import type { IVillageRect } from "@/Villages/village-rect";

/**
 * A village planned in a world: its plan, its kind, and the ground it
 * stands on — its clearing (all it builds and a margin round it), not the
 * whole square its kind may sprawl over: the woods at that square's
 * corners are no part of the village.
 */
export interface IWorldVillage {
  readonly plan: IStructurePlan & { readonly village: NonNullable<IStructurePlan["village"]> };
  readonly definition: IVillageStructureDefinition;
  readonly footprint: IVillageRect;
}

/** How far (horizontally) a point lies from a rect of cells (0 inside it). */
export function distanceToVillage(footprint: IVillageRect, x: number, z: number): number {
  const dx = Math.max(footprint.min_x - x, 0, x - (footprint.max_x + 1));
  const dz = Math.max(footprint.min_z - z, 0, z - (footprint.max_z + 1));
  return Math.hypot(dx, dz);
}

/** The widest a rolled village's footprint is (it starts in the chunk that plans it). */
function widestRolledVillage(): number {
  return villageMaxReach(getStructureDefinition("village") as IVillageStructureDefinition) * 2 + 1;
}

/** Every village whose ground comes within `radius` of world point (x, z). */
export function listVillagesNear(
  state: Pick<ILorahworldServerGameState, "world" | "terrain_generator">,
  config: LorahworldServerConfig,
  x: number,
  z: number,
  radius: number,
): IWorldVillage[] {
  const generator_id = state.terrain_generator ?? config.default_terrain_generator;
  const generator = resolveTerrainGenerator(isKnownTerrainGeneratorId(generator_id) ? generator_id : undefined);
  if (!generator.planChunkStructures) {
    return [];
  }
  const chunk_size: number = config.chunk_size;
  const context = { config, seed: hashStringToSeed(state.world), isTerrainIdTaken: () => false };
  // A rolled village's plan sits with the chunk its footprint starts in,
  // up to its whole width west and north of any of its cells; the spawn
  // town's with the origin's
  const span: number = widestRolledVillage();
  const chunks: [number, number][] = [[0, 0]];
  for (let cx = Math.floor((x - radius - span) / chunk_size); cx <= Math.floor((x + radius) / chunk_size); cx++) {
    for (let cy = Math.floor((z - radius - span) / chunk_size); cy <= Math.floor((z + radius) / chunk_size); cy++) {
      if (cx !== 0 || cy !== 0) {
        chunks.push([cx, cy]);
      }
    }
  }
  const found: IWorldVillage[] = [];
  for (const [cx, cy] of chunks) {
    const chunk = new ChunkCoordinates({ chunk_x: cx, chunk_y: cy, chunk_size });
    for (const plan of generator.planChunkStructures(chunk, context)) {
      const definition = getStructureDefinition(plan.structure_id);
      if (definition.layout !== "village" || !plan.village) {
        continue;
      }
      // The square it may sprawl over first: only a village that near is laid out
      if (distanceToVillage(structureFootprint(plan), x, z) > radius) {
        continue;
      }
      const footprint = villageClearing(definition, plan.village);
      if (distanceToVillage(footprint, x, z) <= radius) {
        found.push({ plan: plan as IWorldVillage["plan"], definition, footprint });
      }
    }
  }
  return found;
}
