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
import { createBoundedMemo, type IBoundedMemo } from "./smooth/bounded-memo";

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
      planVillageSite(
        definition,
        seed,
        chunk_x,
        chunk_y,
        chunk_size,
        ground.villageLand(seed, chunk_size, definition.spawn_exclusion_chunk_radius),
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
