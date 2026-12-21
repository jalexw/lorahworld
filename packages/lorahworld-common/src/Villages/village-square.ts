// village-square.ts
//
// The square of a village and what stands in and round it: the
// centrepiece (a well, a fountain), the market stalls along its edges
// facing in (never across a road's mouth or the ground kept clear), and
// the spots round the centrepiece where villagers with no home of their
// own stand. Pure, with its randomness injected.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { PrefabRotation } from "@/Prefabs/PrefabType";
import type { TVillageCell } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import { villageBuildingRect, yawFacing, type IVillageBuilding } from "./village-building";
import type { TVillageRoadDirection } from "./village-streets";
import { growRect, rectContainsCell, rectsOverlap, type IVillageRect } from "./village-rect";

/** The centrepiece, where the spec puts it. */
export function villageCentrepiece(spec: IVillageSpec): IVillageBuilding {
  const [x, z] = spec.centrepiece_offset;
  return { prefab_id: spec.centrepiece, x, z, rotation: 0 };
}

const STALL_SIDES: readonly { side: TVillageRoadDirection; rotation: PrefabRotation }[] = [
  { side: "west", rotation: 3 },
  { side: "east", rotation: 1 },
  { side: "north", rotation: 0 },
  { side: "south", rotation: 2 },
];

/** How many cells across a stall is, and the free cells between two. */
const STALL_WIDTH = 5 as const satisfies number;
const STALL_GAP = 1 as const satisfies number;

/**
 * The market stalls round the square: on its edges from its corners in,
 * facing in, clear of what is `taken` — and with their backs to no doorstep
 * (the cells `before_doors`) while there is another place for them.
 */
export function villageMarketStalls(
  spec: IVillageSpec,
  random: TSeededRandom,
  roads: readonly TVillageRoadDirection[],
  taken: readonly IVillageRect[],
  before_doors: readonly TVillageCell[],
): IVillageBuilding[] {
  const inset = spec.square_half_size - (STALL_WIDTH - 1) / 2;
  const spots: IVillageBuilding[] = [];
  for (const { side, rotation } of STALL_SIDES) {
    // Never across a road's mouth
    const nearest = (STALL_WIDTH - 1) / 2 + (roads.includes(side) ? spec.road_half_width + 1 : 1);
    for (let along = inset; along >= nearest; along -= STALL_WIDTH + STALL_GAP) {
      for (const at of [-along, along]) {
        const [x, z] =
          side === "west" ? [-inset, at] : side === "east" ? [inset, at] : side === "north" ? [at, -inset] : [at, inset];
        spots.push({ prefab_id: "market_stall", x, z, rotation });
      }
    }
  }
  const shuffled = spots
    .map((spot) => ({ spot, rect: villageBuildingRect(spot), roll: random() }))
    .filter(({ rect }) => !taken.some((other) => rectsOverlap(other, rect, 1)))
    .map((entry) => ({
      ...entry,
      blocks_door: before_doors.some(([x, z]) => rectContainsCell(growRect(entry.rect, 1), x, z)),
    }))
    .sort((a, b) => Number(a.blocks_door) - Number(b.blocks_door) || a.roll - b.roll);
  const count = integerInRange(spec.market_stalls, random());
  const stalls: IVillageBuilding[] = [];
  for (const { spot, rect } of shuffled) {
    if (stalls.length < count && !stalls.some((other) => rectsOverlap(villageBuildingRect(other), rect, STALL_GAP))) {
      stalls.push(spot);
    }
  }
  return stalls;
}

/** The spots on the square round the centrepiece, nearest its front first, facing away from it. */
export function villageSquarePosts(
  spec: IVillageSpec,
  centrepiece: IVillageBuilding,
  taken: readonly IVillageRect[],
): { x: number; z: number; facing_yaw: number }[] {
  const rect = villageBuildingRect(centrepiece);
  const square: IVillageRect = {
    min_x: -spec.square_half_size,
    min_z: -spec.square_half_size,
    max_x: spec.square_half_size,
    max_z: spec.square_half_size,
  };
  const candidates: [number, number][] = [
    [rect.max_x + 2, rect.max_z + 2],
    [rect.min_x - 2, rect.max_z + 2],
    [rect.max_x + 2, Math.round((rect.min_z + rect.max_z) / 2)],
    [rect.min_x - 2, Math.round((rect.min_z + rect.max_z) / 2)],
    [rect.max_x + 2, rect.min_z - 2],
    [rect.min_x - 2, rect.min_z - 2],
  ];
  return candidates
    .filter(
      ([x, z]) =>
        rectContainsCell(square, x, z) &&
        !taken.some((other) => rectContainsCell(other, x, z)),
    )
    .map(([x, z]) => ({ x, z, facing_yaw: yawFacing(x - centrepiece.x, z - centrepiece.z) }));
}
