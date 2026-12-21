// village-back-lots.ts
//
// Lots off the streets: on the free ground behind the houses, at the
// square's corners and past the ends of the streets, each keeping clear of
// everything else — a house by a cell, a farm plot by two — and joined to
// the nearest street, trail or the square by a footpath of its own. Every
// place and turn is weighed — the shorter its footpath the better — so a
// village builds wherever there is room. The houses filling its quarters in and the farm
// plots of its outskirts (`village-infill.ts`) are set so. Pure, with its
// randomness injected.

import { PREFAB_ROTATIONS, type PrefabId } from "@/Prefabs/PrefabType";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, IVillageRoad, IVillageTrail, TVillageCell } from "./VillageLayout";
import type { IVillageZoneSpec, TVillageZone } from "./VillageSpec";
import { villageBuildingRect, villageDoorstep, type IVillageBuilding } from "./village-building";
import { villageWays } from "./village-paths";
import { growRect, rectContainsCell, translateRect, type IVillageRect } from "./village-rect";
import { takenCellCounter } from "./village-taken-cells";

/** A house on a back lot, or a farm plot. */
export type TVillageBackLotKind = Exclude<IVillageLot["kind"], "frontage">;

/** The free cells a house on a back lot, and a farm plot, keeps round it. */
export const VILLAGE_BACK_LOT_CLEARANCE = { back: 1, plot: 2 } as const satisfies Record<TVillageBackLotKind, number>;
/** How many steps of footpath chance is worth when places are weighed. */
const PLACE_SCATTER = 8 as const satisfies number;

export interface IVillageBackLotContext {
  readonly random: TSeededRandom;
  readonly limit: IVillageRect;
  readonly square: IVillageRect;
  readonly roads: readonly IVillageRoad[];
  readonly trails: readonly IVillageTrail[];
  zoneAt(x: number, z: number): IVillageZoneSpec;
}

export interface IVillageBackLotRequest {
  readonly prefab_id: PrefabId;
  /** The zones it may lie in; omitted, any. */
  readonly zones?: readonly TVillageZone[];
  /** The longest its footpath may be. */
  readonly max_path: number;
}

/**
 * Weighs every place for a building of a kind against the lots there are,
 * and gives the best — or null when there is none. The ground is read once: ask again
 * for another building, but call afresh once a lot is added.
 */
export function backLotFinder(
  context: IVillageBackLotContext,
  lots: readonly IVillageLot[],
  kind: TVillageBackLotKind,
): (request: IVillageBackLotRequest) => IVillageLot | null {
  const { limit, square, roads, trails, random } = context;
  const clear = VILLAGE_BACK_LOT_CLEARANCE[kind];
  const rects = lots.map(villageBuildingRect);
  const streets = [square, ...roads.map(({ rect }) => rect)];
  const ways = villageWays(
    limit,
    streets,
    trails.flatMap(({ cells }) => cells),
    rects.map((rect) => growRect(rect, 1)),
  );
  const countTaken = takenCellCounter(limit, [
    ...streets,
    ...trails.map(({ rect }) => rect),
    // A house keeps as far from a plot as the plot does from it
    ...rects.map((rect, i) => (lots[i]!.kind === "plot" ? growRect(rect, VILLAGE_BACK_LOT_CLEARANCE.plot - clear) : rect)),
    ...lots.flatMap(({ path }) => path.map(([x, z]) => ({ min_x: x, max_x: x, min_z: z, max_z: z }))),
  ]);
  return ({ prefab_id, zones, max_path }) => {
    // Each turn of it, and where its footpath takes to the open ground: past the building's own level cell
    const turns = PREFAB_ROTATIONS.map((rotation) => {
      const at_origin: IVillageBuilding = { prefab_id, x: 0, z: 0, rotation };
      const step = villageDoorstep(at_origin);
      return { rotation, rect: villageBuildingRect(at_origin), step, way_x: step.x + step.dx, way_z: step.z + step.dz };
    });
    let best = null as IVillageLot | null;
    let best_score = Number.POSITIVE_INFINITY;
    ways.eachStart((start_x, start_z, steps) => {
      if (steps + 1 > max_path || steps >= best_score) {
        return false;
      }
      for (const { rotation, rect, step, way_x, way_z } of turns) {
        const x = start_x - way_x;
        const z = start_z - way_z;
        if (
          x + rect.min_x < limit.min_x ||
          x + rect.max_x > limit.max_x ||
          z + rect.min_z < limit.min_z ||
          z + rect.max_z > limit.max_z ||
          countTaken(x + rect.min_x - clear, z + rect.min_z - clear, x + rect.max_x + clear, z + rect.max_z + clear) > 0
        ) {
          continue;
        }
        const zone = context.zoneAt(x, z).zone;
        const score = steps + random() * PLACE_SCATTER;
        if (score >= best_score || (zones && !zones.includes(zone))) {
          continue;
        }
        const way = ways.pathFrom(start_x, start_z, [step.dx, step.dz]);
        // The way was read without this building: one leading back through it is none
        const level = translateRect(growRect(rect, 1), x, z);
        if (way.some(([px, pz]) => rectContainsCell(level, px, pz))) {
          continue;
        }
        const path: TVillageCell[] = [[step.x + x, step.z + z], ...way];
        best = { prefab_id, x, z, rotation, kind, zone, setback: 0, path };
        best_score = score;
      }
      return true;
    });
    return best;
  };
}
