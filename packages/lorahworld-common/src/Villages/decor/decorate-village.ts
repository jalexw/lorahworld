// decorate-village.ts
//
// Running a village's decor passes over its plan, in order, each with its
// own random stream seeded from the village's seed and the pass's id —
// adding a pass, or changing one, never shifts another's rolls. The square's
// gravel and the dirt of the streets and trails are laid first. Pure.

import type { TerrainType } from "@/Terrain";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLayout, IVillagePlan } from "../VillageLayout";
import type { IVillageSpec } from "../VillageSpec";
import { villageCellKey, villagePlanCells, type TVillageCellKey } from "../village-cells";
import type { IVillageRect } from "../village-rect";
import type { IVillageDecorPass } from "./VillageDecor";
import { createVillageDecorContext, type IVillageDecorDraft } from "./decor-context";
import { LAMP_POSTS_PASS_ID } from "./lamp-posts";
import { VILLAGE_DECOR_PASSES } from "./registry";

/** Salts a village's seed into its passes' own. */
const DECOR_SEED_SALT = 0x0dec_0a75 as const satisfies number;

/** What the plan's own ground is made of: its square, its streets, its trails. */
function planSurfaces(plan: IVillagePlan): Map<TVillageCellKey, TerrainType> {
  const surfaces = new Map<TVillageCellKey, TerrainType>();
  const lay = (rect: IVillageRect, terrain_type: TerrainType): void => {
    for (let z = rect.min_z; z <= rect.max_z; z++) {
      for (let x = rect.min_x; x <= rect.max_x; x++) {
        surfaces.set(villageCellKey(x, z), terrain_type);
      }
    }
  };
  for (const [x, z] of plan.trails.flatMap(({ cells, patches }) => [...cells, ...patches])) {
    surfaces.set(villageCellKey(x, z), "DIRT");
  }
  for (const road of plan.roads) {
    lay(road.rect, "DIRT");
  }
  lay(plan.square, "GRAVEL");
  return surfaces;
}

export function decorateVillage(
  spec: IVillageSpec,
  plan: IVillagePlan,
  seed: number,
  passes: readonly IVillageDecorPass[] = VILLAGE_DECOR_PASSES,
): Pick<IVillageLayout, "decor" | "surfaces" | "cells" | "lamp_posts"> {
  const surfaces = planSurfaces(plan);
  const draft: IVillageDecorDraft = {
    cells: villagePlanCells(spec, plan),
    surfaces,
    own_ground: new Set(surfaces.keys()),
    blocks: [],
    laid: new Set(),
    standing: new Map(),
  };
  for (const pass of passes) {
    const random = createSeededRandom(hashLatticeSeed(seed, hashStringToSeed(pass.pass_id) | 0, DECOR_SEED_SALT));
    pass.run(createVillageDecorContext(spec, plan, draft, pass, random));
  }
  return {
    decor: draft.blocks,
    surfaces: draft.surfaces,
    cells: draft.cells,
    lamp_posts: draft.blocks
      .filter(({ pass_id, block_type }) => pass_id === LAMP_POSTS_PASS_ID && block_type === "LANTERN")
      .map(({ x, z }) => [x, z] as const),
  };
}
