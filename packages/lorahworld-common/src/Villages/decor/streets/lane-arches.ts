// lane-arches.ts
//
// A lantern arch over the mouth of a lane: a tall post either side of it
// and a rail across, high enough to walk under, a lantern on its middle.
// All of it rests on one post's ground, so the rail is never broken.

import type { IVillageDecorBlock, IVillageDecorContext } from "../VillageDecor";
import { VILLAGE_OVERHEAD_CLEARANCE } from "../decor-context";
import { villageStreetRun } from "../../village-streets";
import { villageLotGround } from "../village-lot-ground";

/** How far into the lane an arch may stand. */
const ARCH_REACH = 4 as const satisfies number;

export function archLaneMouths({ plan, isFree, isBeforeDoor, isNearVillager, putAll }: IVillageDecorContext, most: number): void {
  const lots = villageLotGround(plan);
  let raised = 0;
  for (const lane of plan.roads) {
    if (lane.kind !== "lane" || raised >= most) {
      continue;
    }
    const { axis, step, start, low, high } = villageStreetRun(lane);
    const cell = (along: number, across: number): [number, number] => (axis === "x" ? [along, across] : [across, along]);
    for (let out = 0; out < ARCH_REACH; out++) {
      const along = start + step * out;
      const posts = [cell(along, low - 1), cell(along, high + 1)] as const;
      if (posts.some(([x, z]) => !isFree(x, z) || lots.isLot(x, z) || isBeforeDoor(x, z) || isNearVillager(x, z))) {
        continue;
      }
      const [rest_x, rest_z] = posts[0];
      const arch: IVillageDecorBlock[] = posts.flatMap(([x, z]) =>
        Array.from({ length: VILLAGE_OVERHEAD_CLEARANCE + 1 }, (_, dy) => ({ block_type: "WOOD_LOG" as const, x, z, dy, rest_x, rest_z })),
      );
      for (let across = low; across <= high; across++) {
        const [x, z] = cell(along, across);
        arch.push({ block_type: "OAK_FENCE", x, z, dy: VILLAGE_OVERHEAD_CLEARANCE, rest_x, rest_z });
      }
      const [x, z] = cell(along, Math.floor((low + high) / 2));
      arch.push({ block_type: "LANTERN", x, z, dy: VILLAGE_OVERHEAD_CLEARANCE + 1, rest_x, rest_z });
      if (putAll(arch)) {
        raised++;
        break;
      }
    }
  }
}
