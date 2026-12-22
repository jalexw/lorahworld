// hedgerows.ts
//
// The hedges, fences or low walls (the style's `boundary`) along the
// stretches of street no lot fronts, so a lane reads as a lane: broken into
// lengths with gaps to step through, and none up against a footpath or
// across a street's mouth.

import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageRoad, TVillageCell } from "../../VillageLayout";
import type { TVillageRange } from "../../VillageSpec";
import type { TVillageCellUse } from "../../village-cells";
import { villageStreetRun } from "../../village-streets";
import type { IVillageDecorContext } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";

/** The chance each length along a street is grown, by the kind of street. */
const HEDGE_CHANCE: Record<IVillageRoad["kind"], number> = { main: 0.35, lane: 0.65 };
const HEDGE_LENGTH = [4, 8] as const satisfies TVillageRange;
/** A length cut shorter than this by whatever stands in its way is not grown. */
const SHORTEST_HEDGE = 3 as const satisfies number;
const HEDGE_GAP = [1, 3] as const satisfies TVillageRange;
const WALKED: readonly TVillageCellUse[] = ["path", "trail"];

export function growHedgerows(context: IVillageDecorContext): void {
  const { plan, random, isFree, isBeforeDoor, isNearVillager, isAtRoadEdge, usageAt, put } = context;
  const { boundary } = plan.style.palette.streets;
  const lots = villageLotGround(plan);
  const takesHedge = (x: number, z: number): boolean =>
    isFree(x, z) &&
    isAtRoadEdge(x, z) &&
    !lots.isLot(x, z) &&
    !isBeforeDoor(x, z, 1) &&
    !isNearVillager(x, z) &&
    ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => WALKED.includes(usageAt(x + dx!, z + dz!)));
  for (const road of plan.roads) {
    const { axis, step, start, end, low, high } = villageStreetRun(road);
    const length = Math.abs(end - start) + 1;
    for (const across of [low - 1, high + 1]) {
      // From a cell in, so no hedge stands at the corner of a crossing
      for (let out = 1; out < length - 1; out += integerInRange(HEDGE_GAP, random())) {
        const until = out + integerInRange(HEDGE_LENGTH, random());
        const grown = random() < HEDGE_CHANCE[road.kind];
        const run: TVillageCell[] = [];
        for (; out < Math.min(until, length - 1); out++) {
          const along = start + step * out;
          const cell: TVillageCell = axis === "x" ? [along, across] : [across, along];
          if (!takesHedge(...cell)) {
            break;
          }
          run.push(cell);
        }
        if (grown && run.length >= SHORTEST_HEDGE) {
          run.forEach(([x, z]) => put({ block_type: boundary, x, z, dy: 0 }));
        }
      }
    }
  }
}
