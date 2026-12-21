// village-infill.ts
//
// What a village builds off its streets once they are lined: first the farm
// plots of its outskirts — fields, pens, apiaries, gardens, at the edge
// where there is room for them, nearer in where there is not — then houses
// on back lots, until its quarters are full or it has the buildings it
// rolled. Each is set by `village-back-lots.ts`; one there is no room for is
// passed over for another kind. Pure, with its randomness injected.

import type { PrefabId } from "@/Prefabs/PrefabType";
import { pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot } from "./VillageLayout";
import type { IVillageBuildingWeight } from "./VillageSpec";
import { backLotFinder, type IVillageBackLotContext, type TVillageBackLotKind } from "./village-back-lots";
import type { IVillageStyle } from "./village-styles";

export interface IVillageInfillRequest {
  readonly kind: TVillageBackLotKind;
  /** What to build from, by weight. */
  readonly weights: readonly IVillageBuildingWeight[];
  readonly style: IVillageStyle;
  /** How many to build, room allowing. */
  readonly count: number;
  readonly max_path: number;
  /** Whether what finds no room in its own zones may be built in any. */
  readonly anywhere: boolean;
}

/** Build up to `count` lots off the streets, clear of the `lots` there are. */
export function fillVillageBackLots(
  context: IVillageBackLotContext,
  lots: readonly IVillageLot[],
  { kind, weights, style, count, max_path, anywhere }: IVillageInfillRequest,
): IVillageLot[] {
  const built: IVillageLot[] = [];
  let find = backLotFinder(context, lots, kind);
  // What the style (or the land, through it) weighs at nothing is never built
  let entries = weights
    .map((entry) => ({ ...entry, weight: entry.weight * (style.weights[entry.prefab_id] ?? 1) }))
    .filter(({ weight }) => weight > 0);
  let zoned = true;
  const countBuilt = (prefab_id: PrefabId): number =>
    [...lots, ...built].filter((lot) => lot.prefab_id === prefab_id).length;
  const passed_over = new Set<PrefabId>();
  while (built.length < count) {
    entries = entries.filter(({ prefab_id, most }) => most === undefined || countBuilt(prefab_id) < most);
    const left = entries.filter(({ prefab_id }) => !passed_over.has(prefab_id));
    if (left.length === 0) {
      if (!anywhere || !zoned) {
        break;
      }
      zoned = false;
      passed_over.clear();
      continue;
    }
    const { prefab_id, zones } = pickWeighted(left, context.random());
    const lot = find({ prefab_id, max_path, zones: zoned ? zones : undefined });
    if (!lot) {
      // Nor will there be room later: the village only fills up
      passed_over.add(prefab_id);
      continue;
    }
    built.push(lot);
    find = backLotFinder(context, [...lots, ...built], kind);
  }
  return built;
}
