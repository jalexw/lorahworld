// ground-features.ts
//
// What may grow or lie on a village's open ground, as data: each feature,
// how often it turns up in each ring of the village (against open grass) in
// a green land — its flora's `growth` thins or thickens it elsewhere — and
// how it is laid about a cell, of what the flora's `grounds` name. Laying one is a try: whatever does not
// fit is left out.

import type { BlockType } from "@/Blocks/BlockType";
import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { BOULDER_KIND_DEFINITIONS } from "@/Terrain/ChunkTerrainGenerator/biomes/boulder-kinds";
import { boulderCells } from "@/Terrain/ChunkTerrainGenerator/biomes/boulder-shape";
import type { TVillageRange, TVillageZone } from "../../VillageSpec";
import type { TVillageGrowth } from "../../flora";
import type { IVillageDecorContext } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";
import { plantVillageTree } from "./village-trees";

export interface IVillageGroundFeature {
  readonly feature_id: "grass" | TVillageGrowth;
  readonly weight: Record<TVillageZone, number>;
  lay(context: IVillageDecorContext, x: number, z: number): void;
}

/** The trees of a copse, from the first: far enough apart that small crowns do not touch. */
const COPSE_SPREAD = [[0, 0], [3, 1], [-1, 3], [-3, -1], [1, -3], [4, -2], [-4, 2]] as const satisfies readonly (readonly [number, number])[];
const COPSE_TREES = [3, 5] as const satisfies TVillageRange;

/** Scatter a few plants about a cell, `reach` cells either way. */
function scatter(
  { plan, random, isFree, put }: IVillageDecorContext,
  x: number,
  z: number,
  plants: readonly BlockType[],
  count: TVillageRange,
  reach: number,
): void {
  const lots = villageLotGround(plan);
  for (let left = integerInRange(count, random()); left > 0; left--) {
    const at_x = x + Math.floor(random() * (2 * reach + 1)) - reach;
    const at_z = z + Math.floor(random() * (2 * reach + 1)) - reach;
    const block_type = plants[Math.floor(random() * plants.length)]!;
    if (isFree(at_x, at_z) && !lots.isLot(at_x, at_z)) {
      put({ block_type, x: at_x, z: at_z, dy: 0 });
    }
  }
}

function layBoulder({ plan, random, putAll }: IVillageDecorContext, x: number, z: number): void {
  const kind = plan.flora.grounds.boulder;
  const cells = boulderCells({
    kind, center_x: 0, center_z: 0, base_y: 0, radius_x: 1, radius_z: 1, height: 2,
    seed: Math.floor(random() * 0x1_0000_0000),
  });
  const { body_block, accent } = BOULDER_KIND_DEFINITIONS[kind];
  if (villageLotGround(plan).isClear(x, z, 1)) {
    putAll(
      cells.map(({ dx, dy, dz, accent: is_accent }) => ({
        block_type: is_accent && accent ? accent.block : body_block,
        x: x + dx,
        z: z + dz,
        dy,
        rest_x: x,
        rest_z: z,
      })),
    );
  }
}

export const VILLAGE_GROUND_FEATURES: readonly IVillageGroundFeature[] = [
  // Open grass: most of it stays that
  { feature_id: "grass", weight: { core: 5, inner: 4, outer: 4.5 }, lay: () => {} },
  {
    feature_id: "tree",
    weight: { core: 2, inner: 3, outer: 3 },
    lay: (context, x, z) => void plantVillageTree(context, context.plan.style.palette.streets.trees, x, z),
  },
  {
    feature_id: "copse",
    weight: { core: 0, inner: 0.4, outer: 1.2 },
    lay(context, x, z) {
      const { plan, random } = context;
      // All of a kind, as trees seeded from one another are
      const { trees } = plan.style.palette.streets;
      const kind = trees[Math.floor(random() * trees.length)]!;
      for (const [dx, dz] of COPSE_SPREAD.slice(0, integerInRange(COPSE_TREES, random()))) {
        plantVillageTree(context, [kind], x + dx, z + dz);
      }
      scatter(context, x, z, plan.flora.grounds.undergrowth, [2, 4], 4);
    },
  },
  {
    feature_id: "bushes",
    weight: { core: 1.5, inner: 2, outer: 1.5 },
    lay: (context, x, z) => scatter(context, x, z, context.plan.flora.grounds.bushes, [2, 4], 1),
  },
  {
    feature_id: "flowers",
    weight: { core: 1.5, inner: 1.5, outer: 1 },
    lay: (context, x, z) =>
      scatter(context, x, z, [...context.plan.flora.grounds.tufts, ...context.plan.style.palette.flowers], [4, 8], 2),
  },
  {
    feature_id: "rocks",
    weight: { core: 0.3, inner: 0.4, outer: 0.5 },
    lay: (context, x, z) => scatter(context, x, z, context.plan.flora.grounds.rocks, [2, 3], 1),
  },
  { feature_id: "boulder", weight: { core: 0, inner: 0.2, outer: 0.5 }, lay: layBoulder },
];
