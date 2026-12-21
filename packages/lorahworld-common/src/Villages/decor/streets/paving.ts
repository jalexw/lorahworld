// paving.ts
//
// What the square, the streets and the footpaths are made of (the kind of
// village's `streetscape`, in its style's worn ground), and their edges:
// worn verges, wider ground where streets meet, and trodden corners where a
// footpath comes out on a street — so no street is a ruled strip.
//
// The verge is a cell at the street's very edge. On a lot's ground nothing
// but that cell is touched, and only its surface.

import type { TerrainType } from "@/Terrain";
import type { IVillageDecorContext, IVillageDecorPass } from "../VillageDecor";
import type { IVillageRoad } from "../../VillageLayout";
import { growRect, rectContainsCell, type IVillageRect } from "../../village-rect";
import { villageStreetRun } from "../../village-streets";
import { villageLotGround } from "../village-lot-ground";
import type { IVillageStreetscape } from "./VillageStreetscape";
import { pavingAt, pavingReachAt, spillOf, wearAt } from "./paving-mix";

export const PAVING_PASS_ID = "paving" as const satisfies string;

/** The verge is worn where the noise climbs above the first of these, and a second cell out above the other. */
const VERGE_WORN_ABOVE = [0.6, 0.72] as const satisfies readonly number[];
/** The chance each cell beside a footpath's mouth is trodden too. */
const MOUTH_WORN_CHANCE = 0.6 as const satisfies number;
/** The chance a paved cell of the square beside ground kept clear is worn. */
const TRODDEN_CHANCE = 0.55 as const satisfies number;

function eachCell(rect: IVillageRect, visit: (x: number, z: number) => void): void {
  for (let z = rect.min_z; z <= rect.max_z; z++) {
    for (let x = rect.min_x; x <= rect.max_x; x++) {
      visit(x, z);
    }
  }
}

/** The ground at the corners where a street leaves another (or the square), and where it joins one. */
function crossingCorners(road: IVillageRoad): [number, number][] {
  const { axis, step, start, end, low, high } = villageStreetRun(road);
  const corners: [number, number][] = [];
  for (const [from, inward] of road.joined ? ([[start, step], [end, -step]] as const) : ([[start, step]] as const)) {
    for (const [edge, out] of [[low, -1], [high, 1]] as const) {
      for (const [i, j] of [[0, 1], [1, 1], [0, 2]] as const) {
        const along = from + inward * i;
        const across = edge + out * j;
        corners.push(axis === "x" ? [along, across] : [across, along]);
      }
    }
  }
  return corners;
}

function pave(context: IVillageDecorContext, streetscape: IVillageStreetscape): void {
  const { plan, random, surface, usageAt } = context;
  const { worn_ground, footpath } = plan.style.palette.streets;
  const seed = Math.floor(random() * 0x1_0000_0000);
  const lots = villageLotGround(plan);
  const shareAt = (x: number, z: number): number => Math.max(Math.abs(x), Math.abs(z)) / plan.extent;
  const streetAt = (kind: IVillageRoad["kind"], x: number, z: number): TerrainType => {
    const reaches = kind === "main" ? streetscape.roads : streetscape.lanes;
    return pavingAt(pavingReachAt(reaches, shareAt(x, z), seed, x, z), worn_ground, seed, x, z);
  };
  const isLand = (x: number, z: number): boolean => {
    const use = usageAt(x, z);
    return use === "unbuilt" || use === "pad";
  };
  /** Wear the land in patches along the outside of a paved rect. */
  const wearVerge = (rect: IVillageRect, spill: (x: number, z: number) => TerrainType): void => {
    VERGE_WORN_ABOVE.forEach((above, index) => {
      const inner = growRect(rect, index);
      eachCell(growRect(rect, index + 1), (x, z) => {
        if (
          !rectContainsCell(inner, x, z) &&
          isLand(x, z) &&
          (index === 0 || !lots.isLot(x, z)) &&
          wearAt(seed, x, z) > above
        ) {
          surface(x, z, spill(x, z));
        }
      });
    });
  };

  eachCell(plan.square, (x, z) => {
    if (usageAt(x, z) !== "square") {
      return;
    }
    const beside_kept = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dz) => usageAt(x + dx, z + dz) === "reserved"));
    const paved = pavingAt(streetscape.square, worn_ground, seed, x, z);
    surface(x, z, beside_kept && random() < TRODDEN_CHANCE ? spillOf(paved) : paved);
  });
  wearVerge(plan.square, () => spillOf(streetscape.square.base));
  for (const { kind, rect } of plan.roads) {
    eachCell(rect, (x, z) => void surface(x, z, streetAt(kind, x, z)));
    wearVerge(rect, (x, z) => spillOf(streetAt(kind, x, z)));
  }
  for (const road of plan.roads) {
    for (const [x, z] of crossingCorners(road)) {
      if (isLand(x, z) && (!lots.isLot(x, z) || context.isAtRoadEdge(x, z))) {
        surface(x, z, spillOf(streetAt(road.kind, x, z)));
      }
    }
  }
  for (const { path } of [...plan.buildings, ...plan.plots]) {
    for (const [x, z] of path) {
      const paving = streetscape.paths && pavingReachAt(streetscape.paths, shareAt(x, z), seed, x, z);
      surface(x, z, paving ? pavingAt(paving, worn_ground, seed, x, z) : footpath);
    }
    const [end_x, end_z] = path[path.length - 1]!;
    for (const [x, z] of [[end_x - 1, end_z], [end_x + 1, end_z], [end_x, end_z - 1], [end_x, end_z + 1]] as const) {
      if (isLand(x, z) && context.isAtRoadEdge(x, z) && random() < MOUTH_WORN_CHANCE) {
        surface(x, z, "DIRT");
      }
    }
  }
}

export const PAVING_PASS: IVillageDecorPass = {
  pass_id: PAVING_PASS_ID,
  stands_on: ["square", "road", "lane", "path"],
  run(context) {
    if (context.spec.streetscape) {
      pave(context, context.spec.streetscape);
    }
  },
};
