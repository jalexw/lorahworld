// village-square.ts
//
// The square of a village and what stands in and round it: the
// centrepiece (a well, a fountain), the market stalls along its edges
// facing in (never across a road's mouth or the ground kept clear), and
// the spots round the centrepiece where villagers with no home of their
// own stand. Pure, with its randomness injected.

import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { PrefabRotation } from "@/Prefabs/PrefabType";
import type { IVillageSpec } from "./VillageSpec";
import { villageBuildingRect, yawFacing, type IVillageBuilding } from "./village-building";
import type { TVillageRoadDirection } from "./village-frontages";
import { rectContainsCell, rectsOverlap, type IVillageRect } from "./village-rect";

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

/** The market stalls round the square: on its edges, facing in. */
export function villageMarketStalls(
  spec: IVillageSpec,
  random: TSeededRandom,
  roads: readonly TVillageRoadDirection[],
  taken: readonly IVillageRect[],
): IVillageBuilding[] {
  const h = spec.square_half_size;
  const [min, max] = spec.market_stalls;
  const count = min + Math.floor(random() * (max - min + 1));
  const inset = h - 2;
  const spots: IVillageBuilding[] = [];
  for (const { side, rotation } of STALL_SIDES) {
    for (const along of [-(h - 4), 0, h - 4]) {
      if (along === 0 && roads.includes(side)) {
        continue; // never across a road's mouth
      }
      const [x, z] =
        side === "west" ? [-inset, along] : side === "east" ? [inset, along] : side === "north" ? [along, -inset] : [along, inset];
      spots.push({ prefab_id: "market_stall", x, z, rotation });
    }
  }
  const stalls: IVillageBuilding[] = [];
  while (stalls.length < count && spots.length > 0) {
    const [spot] = spots.splice(Math.floor(random() * spots.length), 1);
    const rect = villageBuildingRect(spot!);
    const clear =
      !taken.some((other) => rectsOverlap(other, rect, 1)) &&
      !stalls.some((other) => rectsOverlap(villageBuildingRect(other), rect, 1));
    if (clear) {
      stalls.push(spot!);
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
