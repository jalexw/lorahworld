// village-sites.ts
//
// The biome generators' side of planning villages: a rolled village is
// planned on the land the generator's ground gives it (`chunk-ground`'s
// `villageLand`), and the spawn town on the plaza and the lands round it
// (`spawnTownGround`). A site is asked for over and over — by every chunk
// it might cover, by every chunk the spacing rule weighs it against, by the
// server looking for villages near its players — so plans are remembered.

import {
  getStructureDefinition,
  type IStructurePlan,
  type IVillageStructureDefinition,
} from "@/Structures";
import { planSpawnTown, planVillageSite } from "@/Villages/village-site";
import type { IBiomeStructureGround } from "./chunk-ground";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "./constants";
import { createBoundedMemo, type IBoundedMemo } from "./smooth/bounded-memo";
import { VILLAGE_HILL_FADE, VILLAGE_LEVEL_BLEND } from "./smooth/constants";

/** How many plans (or refusals) each generator's ground remembers: the candidates of a few players' surroundings. */
const MAX_REMEMBERED_PLANS = 2048 as const satisfies number;

const plans = new WeakMap<IBiomeStructureGround, IBoundedMemo<IStructurePlan | null>>();

function rememberedPlans(ground: IBiomeStructureGround): IBoundedMemo<IStructurePlan | null> {
  let memo = plans.get(ground);
  if (!memo) {
    memo = createBoundedMemo(MAX_REMEMBERED_PLANS);
    plans.set(ground, memo);
  }
  return memo;
}

/**
 * The open ground a village keeps between its footprint and the chunk the
 * next structure may start in: as far as it reshapes the land round itself
 * — blending its ground back into it, and letting the hills it flattened
 * rise again — so no two structures ever shape the same ground.
 */
export const VILLAGE_NEIGHBOUR_GAP = Math.max(VILLAGE_LEVEL_BLEND, VILLAGE_HILL_FADE);

/**
 * How many cells from the start of the chunk that rolled it a village's
 * footprint must end within: the next structure stands
 * STRUCTURE_MIN_CHUNK_DISTANCE chunks on at the nearest.
 */
export function villageSiteSpan(chunk_size: number): number {
  return STRUCTURE_MIN_CHUNK_DISTANCE * chunk_size - VILLAGE_NEIGHBOUR_GAP;
}

/** A planned village told the biome of the chunk its centre lies in: often not the one that rolled it. */
function inItsBiome(
  plan: IStructurePlan | null,
  seed: number,
  chunk_size: number,
  ground: IBiomeStructureGround,
): IStructurePlan | null {
  if (!plan?.village) {
    return plan;
  }
  const { centre_x, centre_z } = plan.village;
  const biome = ground.biome(seed, Math.floor(centre_x / chunk_size), Math.floor(centre_z / chunk_size), chunk_size);
  return { ...plan, village: { ...plan.village, biome } };
}

/** The village a chunk would build, footprint starting in it, on biome ground. */
export function planBiomeVillageSite(
  definition: IVillageStructureDefinition,
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: IBiomeStructureGround,
): IStructurePlan | null {
  return rememberedPlans(ground).get(
    `${definition.structure_id},${seed},${chunk_x},${chunk_y},${chunk_size}`,
    () =>
      inItsBiome(
        planVillageSite(
          definition,
          seed,
          chunk_x,
          chunk_y,
          chunk_size,
          ground.villageLand(seed, chunk_size, definition.spawn_exclusion_chunk_radius),
          villageSiteSpan(chunk_size),
        ),
        seed,
        chunk_size,
        ground,
      ),
  );
}

/** The spawn town of a biome world. */
export function planBiomeSpawnTown(
  seed: number,
  chunk_size: number,
  ground: IBiomeStructureGround,
): IStructurePlan {
  const town = getStructureDefinition("town");
  if (town.layout !== "village") {
    throw new Error("The town is not laid out as a village");
  }
  return rememberedPlans(ground).get(`${town.structure_id},${seed},0,0,${chunk_size}`, () =>
    planSpawnTown(town, seed, ground.spawnTownGround(seed, chunk_size)),
  )!;
}
