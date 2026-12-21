// farm-stores.ts
//
// What a farm keeps outside its fence: a hay stook, bales or a woodpile on
// the free ground just off the lot of a farm plot, by what it farms.

import type { BlockType } from "@/Blocks/BlockType";
import { BLOCK_FACINGS } from "@/Blocks/block-facing";
import type { PrefabId } from "@/Prefabs/PrefabType";
import type { TVillageCell } from "../../VillageLayout";
import { villageLotRect } from "../../village-queries";
import { growRect } from "../../village-rect";
import { shuffled } from "../shuffled";
import type { IVillageDecorContext } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";

/** The stacks standing side by side, each bottom block first. */
type TFarmStore = readonly (readonly BlockType[])[];

const HAY: TFarmStore = [["HAY_BALE", "HAY_BALE"], ["HAY_BALE"]];
const WOOD: TFarmStore = [["WOODPILE", "WOODPILE"], ["WOODPILE"]];
const HARVEST: TFarmStore = [["CRATE"], ["PUMPKIN"]];

export const VILLAGE_FARM_STORES: Partial<Record<PrefabId, TFarmStore>> = {
  wheat_field: HAY,
  animal_pen: HAY,
  hay_yard: HAY,
  lumber_yard: WOOD,
  orchard: HARVEST,
  vegetable_garden: HARVEST,
};

const FARM_STORE_CHANCE = 0.7 as const satisfies number;

export function stackFarmStores({ plan, random, isFree, isBeforeDoor, isNearVillager, usageAt, putAll }: IVillageDecorContext): void {
  const lots = villageLotGround(plan);
  for (const plot of plan.plots) {
    const store = VILLAGE_FARM_STORES[plot.prefab_id];
    const kept = random() < FARM_STORE_CHANCE;
    const facing = BLOCK_FACINGS[Math.floor(random() * BLOCK_FACINGS.length)]!;
    if (!store || !kept) {
      continue;
    }
    // Along the lot's outside, a stack a cell
    const { min_x, min_z, max_x, max_z } = growRect(villageLotRect(plot), 1);
    const spots: TVillageCell[] = [];
    for (let x = min_x + 1; x < max_x - store.length; x++) {
      spots.push([x, min_z], [x, max_z]);
    }
    const free = shuffled(spots, random).find(([x, z]) =>
      store.every(
        (_, i) =>
          isFree(x + i, z) &&
          !lots.isLot(x + i, z) &&
          !isBeforeDoor(x + i, z) &&
          !isNearVillager(x + i, z) &&
          usageAt(x + i, z - 1) !== "path" &&
          usageAt(x + i, z + 1) !== "path",
      ),
    );
    if (free) {
      const [x, z] = free;
      putAll(
        store.flatMap((stack, i) =>
          stack.map((block_type, dy) => ({ block_type, x: x + i, z, dy, ...(block_type === "WOODPILE" ? { facing } : {}) })),
        ),
      );
    }
  }
}
