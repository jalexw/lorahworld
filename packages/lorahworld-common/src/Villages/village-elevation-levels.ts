// village-elevation-levels.ts
//
// The level each of a village's pads (`village-pads.ts`) is made flat at:
// the land's own where the pad lies — before its building's door —, to a
// whole block, held near enough to its neighbours' levels that the ground
// can climb from one to the other no steeper than VILLAGE_GROUND_MAX_SLOPE.
// Two pads may differ by a block for every two cells of ground between
// what stands on them, so houses a single cell apart share a level and a
// street steps up a hillside in terraces. The first pad, the square, never
// moves. Pure.

import {
  villageBuildingFrontPost,
  villageBuildingRect,
  villageFrontDirection,
  type IVillageBuilding,
} from "./village-building";
import type { IVillagePad } from "./village-pads";
import type { IVillageRect } from "./village-rect";

/**
 * The most the village's ground rises from one vertex to the next, straight
 * or diagonally — so no column of it rises more than this across it (but
 * those bridging a single cell between two houses a level apart): the
 * steepest a column may be and still have something stand on it
 * (`HEIGHTFIELD_LEVEL_CELL_MAX_RISE`).
 */
export const VILLAGE_GROUND_MAX_SLOPE = 0.5 as const satisfies number;

/** A pad and the level it is made flat at. */
export interface IVillageLevelledPad {
  /** The cells the pad covers. */
  readonly rect: IVillageRect;
  /**
   * The cells that are level whatever lies beside them: a building's own
   * and its doorstep, or the whole of a pad with no building. The rest of
   * the pad (its margin) gives way where a neighbour at another level
   * crowds it.
   */
  readonly core: readonly IVillageRect[];
  readonly level: number;
}

/** How many vertices apart two rects of cells lie, a diagonal step counting one (0: they touch). */
export function cellRectGap(a: IVillageRect, b: IVillageRect): number {
  return Math.max(
    b.min_x - (a.max_x + 1),
    a.min_x - (b.max_x + 1),
    b.min_z - (a.max_z + 1),
    a.min_z - (b.max_z + 1),
    0,
  );
}

/** The cells before a building's door: its own and one either side, a cell deep. */
function doorstepRect(building: IVillageBuilding): IVillageRect {
  const rect = villageBuildingRect(building);
  const [dx, dz] = villageFrontDirection(building.rotation);
  if (dz !== 0) {
    const z = dz > 0 ? rect.max_z + 1 : rect.min_z - 1;
    return { min_x: building.x - 1, max_x: building.x + 1, min_z: z, max_z: z };
  }
  const x = dx > 0 ? rect.max_x + 1 : rect.min_x - 1;
  return { min_x: x, max_x: x, min_z: building.z - 1, max_z: building.z + 1 };
}

/** The cells of a pad nothing may tilt. */
export function villagePadCore(pad: IVillagePad): readonly IVillageRect[] {
  return pad.building ? [villageBuildingRect(pad.building), doorstepRect(pad.building)] : [pad.rect];
}

/** How many whole blocks the ground between two pads has room to climb. */
export function villagePadStep(a: readonly IVillageRect[], b: readonly IVillageRect[]): number {
  const gap = Math.min(...a.flatMap((rect) => b.map((other) => cellRectGap(rect, other))));
  return gap === 0 ? 0 : Math.max(1, Math.floor(gap * VILLAGE_GROUND_MAX_SLOPE));
}

/** Where the land is read for a pad's level: before its building's door, or at its middle. */
function padLevelPoint(pad: IVillagePad): readonly [x: number, z: number] {
  if (pad.building) {
    const post = villageBuildingFrontPost(pad.building);
    return [post.x + 0.5, post.z + 0.5];
  }
  return [(pad.rect.min_x + pad.rect.max_x + 1) / 2, (pad.rect.min_z + pad.rect.max_z + 1) / 2];
}

/** The lowest levels at most `levels` + the steps between them allow (every pair settled at once). */
function settle(levels: number[], steps: readonly (readonly number[])[]): number[] {
  const settled = [...levels];
  let moved = true;
  while (moved) {
    moved = false;
    for (let a = 0; a < settled.length; a++) {
      for (let b = 0; b < settled.length; b++) {
        const most = settled[b]! + steps[a]![b]!;
        if (settled[a]! > most) {
          settled[a] = most;
          moved = true;
        }
      }
    }
  }
  return settled;
}

/**
 * Every pad at its level: the first at `floor_y`, each other at the
 * land's (`landAt`, in layout coordinates), moved as little as its
 * neighbours ask.
 */
export function levelVillagePads(
  pads: readonly IVillagePad[],
  floor_y: number,
  landAt: (x: number, z: number) => number,
): IVillageLevelledPad[] {
  const cores = pads.map(villagePadCore);
  const steps = cores.map((a) => cores.map((b) => villagePadStep(a, b)));
  // How far each pad may lie from the square, through the pads between
  const reach = settle(pads.map((_, index) => (index === 0 ? 0 : Number.POSITIVE_INFINITY)), steps);
  const wanted = pads.map((pad, index) => {
    const land = index === 0 ? floor_y : Math.round(landAt(...padLevelPoint(pad)));
    return Math.min(Math.max(land, floor_y - reach[index]!), floor_y + reach[index]!);
  });
  // Halfway between lowering every pad to its neighbours and raising them:
  // both keep to the steps, so their middle does
  const lowered = settle(wanted, steps);
  const raised = settle(wanted.map((level) => -level), steps).map((level) => -level);
  return pads.map((pad, index) => ({
    rect: pad.rect,
    core: cores[index]!,
    level: Math.floor((lowered[index]! + raised[index]!) / 2) + 0,
  }));
}
