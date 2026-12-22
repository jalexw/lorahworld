// village-zones.ts
//
// Which ring of a village a cell lies in — by its distance from the centre
// as a share of the village's extent — and the buildings rolled for a lot
// there: the spec's weights as the village's style bends them, less what
// belongs in another zone or the village already has enough of. Pure.

import type { PrefabId } from "@/Prefabs/PrefabType";
import { pickWeighted, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageBuildingWeight, IVillageZoneSpec } from "./VillageSpec";
import type { IVillageStyle } from "./village-styles";

/** The zone of a cell of a village reaching `extent` cells from its centre. */
export function villageZoneAt(
  zones: readonly IVillageZoneSpec[],
  extent: number,
  x: number,
  z: number,
): IVillageZoneSpec {
  const share = Math.hypot(x, z) / extent;
  return zones.find((zone) => share <= zone.reach) ?? zones[zones.length - 1]!;
}

/** A building for a lot in a zone, or null when the village has none left to build there. */
export function rollVillageBuilding(
  weights: readonly IVillageBuildingWeight[],
  style: IVillageStyle,
  zone: IVillageZoneSpec["zone"],
  countBuilt: (prefab_id: PrefabId) => number,
  random: TSeededRandom,
): PrefabId | null {
  const entries = weights
    .filter(
      (entry) =>
        (entry.zones === undefined || entry.zones.includes(zone)) &&
        (entry.most === undefined || countBuilt(entry.prefab_id) < entry.most),
    )
    .map(({ prefab_id, weight }) => ({ prefab_id, weight: weight * (style.weights[prefab_id] ?? 1) }));
  const roll = random();
  return entries.some((entry) => entry.weight > 0) ? pickWeighted(entries, roll).prefab_id : null;
}
