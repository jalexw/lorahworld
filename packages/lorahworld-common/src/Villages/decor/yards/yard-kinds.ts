// yard-kinds.ts
//
// Which buildings of a village are homes, with a yard of their own to bound
// and to garden. The rest — barns, shops, the gardens and the green, which
// come with fences of their own — stand open.

import type { PrefabId } from "@/Prefabs/PrefabType";
import type { IVillageLot } from "../../VillageLayout";

const HOMES: ReadonlySet<PrefabId> = new Set<PrefabId>([
  "cottage",
  "thatched_cottage",
  "log_cabin",
  "stone_house",
  "brick_house",
  "townhouse",
]);

export function isVillageHome(lot: IVillageLot): boolean {
  return HOMES.has(lot.prefab_id);
}
