// market-clutter.ts
//
// The clutter of a market: the goods stacked beside and behind each stall —
// never before its counter, on a road's way across the square, nor on
// anybody's lot.

import type { BlockType } from "@/Blocks/BlockType";
import { integerInRange, pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { TVillageCell } from "../../VillageLayout";
import type { TVillageRange } from "../../VillageSpec";
import { villageBuildingRect, villageFrontDirection } from "../../village-building";
import { growRect, rectContainsCell } from "../../village-rect";
import type { IVillageDecorContext } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";
import { shuffled } from "../shuffled";
import { isBeforeStall } from "./stall-fronts";

/** What stands by a stall, bottom block first. */
const GOODS: readonly { readonly stack: readonly BlockType[]; readonly weight: number }[] = [
  { stack: ["CRATE"], weight: 4 },
  { stack: ["CRATE", "CRATE"], weight: 2 },
  { stack: ["BARREL"], weight: 3 },
  { stack: ["BARREL", "LANTERN"], weight: 1.5 },
  { stack: ["CRATE", "PUMPKIN"], weight: 1.5 },
  { stack: ["HAY_BALE"], weight: 2 },
  { stack: ["PUMPKIN"], weight: 2 },
];
const GOODS_PER_STALL = [2, 4] as const satisfies TVillageRange;
/** How many rows from its counter the ground beside a stall is left open for customers. */
const COUNTER_ROWS = 2 as const satisfies number;

export function strewMarketClutter({
  spec, plan, random, usageAt, isBeforeDoor, isNearVillager, putAll,
}: IVillageDecorContext): void {
  const lots = villageLotGround(plan);
  const way = spec.road_half_width + 1;
  for (const stall of plan.stalls) {
    const rect = villageBuildingRect(stall);
    const [dx, dz] = villageFrontDirection(stall.rotation);
    /** How far back from its counter's front row a cell lies. */
    const back = (x: number, z: number): number =>
      dx > 0 ? rect.max_x - x : dx < 0 ? x - rect.min_x : dz > 0 ? rect.max_z - z : z - rect.min_z;
    const spots: TVillageCell[] = [];
    const around = growRect(rect, 1);
    for (let z = around.min_z; z <= around.max_z; z++) {
      for (let x = around.min_x; x <= around.max_x; x++) {
        const use = usageAt(x, z);
        if (
          !rectContainsCell(rect, x, z) &&
          back(x, z) >= COUNTER_ROWS &&
          (use === "square" || use === "square_edge" || use === "unbuilt") &&
          Math.abs(x) > way &&
          Math.abs(z) > way &&
          !lots.isLot(x, z) &&
          !isBeforeDoor(x, z, 1) &&
          !isBeforeStall(plan, x, z) &&
          !isNearVillager(x, z)
        ) {
          spots.push([x, z]);
        }
      }
    }
    for (const [x, z] of shuffled(spots, random).slice(0, integerInRange(GOODS_PER_STALL, random()))) {
      const { stack } = pickWeighted(GOODS, random());
      putAll(stack.map((block_type, dy) => ({ block_type, x, z, dy })));
    }
  }
}
