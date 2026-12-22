// village-people.ts
//
// Where a village's people stand as it is laid out: each before the first
// of their homes the village has that nobody else stands before — a
// building on a street, else a farm plot — or, without one, on the square
// round the centrepiece. Pure, with its randomness injected.

import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, IVillageResidentPost } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import { villageBuildingFrontPost, type IVillageBuilding } from "./village-building";
import type { IVillageRect } from "./village-rect";
import { villageSquarePosts } from "./village-square";

export function postVillageResidents(
  spec: IVillageSpec,
  random: TSeededRandom,
  centrepiece: IVillageBuilding,
  lots: readonly IVillageLot[],
  /** What stands on the square, and its ground kept clear. */
  taken: readonly IVillageRect[],
): IVillageResidentPost[] {
  const claimed = new Set<IVillageLot>();
  const square = villageSquarePosts(spec, centrepiece, taken);
  const posts: IVillageResidentPost[] = [];
  for (const resident of spec.residents) {
    if (random() >= resident.chance) {
      continue;
    }
    const home = resident.homes
      .map((prefab_id) => lots.find((lot) => lot.prefab_id === prefab_id && !claimed.has(lot)))
      .find((lot) => lot !== undefined);
    if (home) {
      claimed.add(home);
      posts.push({ npc_type_id: resident.npc_type_id, ...villageBuildingFrontPost(home) });
      continue;
    }
    const spot = square.shift();
    if (spot) {
      posts.push({ npc_type_id: resident.npc_type_id, ...spot });
    }
  }
  return posts;
}
