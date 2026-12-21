// lamp-posts.ts
//
// The lamp posts of a village — a post of its style's with a lantern on it
// — lighting it at night: at the square's corners, either side of where
// each main road leaves it, and along every street, every so many cells on
// alternate sides at its edge — never before a door or beside a villager,
// and never two together where streets meet.

import { villageStreetRun } from "../village-streets";
import type { TVillageCell } from "../VillageLayout";
import type { IVillageDecorPass } from "./VillageDecor";

export const LAMP_POSTS_PASS_ID = "lamp_posts" as const satisfies string;

/** How far into a street its first lamp post stands. */
const FIRST_LAMP = 3 as const satisfies number;
/** Where one may stand instead when its own place is taken: this many cells along. */
const LAMP_SHIFTS = [0, 1, -1, 2, -2] as const satisfies readonly number[];
/** Along the streets, no lamp post stands within this many cells of another. */
const LAMP_CLEARANCE = 3 as const satisfies number;

export const LAMP_POSTS_PASS: IVillageDecorPass = {
  pass_id: LAMP_POSTS_PASS_ID,
  run({ spec, plan, isBeforeDoor, isNearVillager, isFree, putAll }) {
    const lamps: TVillageCell[] = [];
    const light = (x: number, z: number, clearance: number): boolean => {
      const placed =
        isFree(x, z) &&
        !isBeforeDoor(x, z) &&
        !isNearVillager(x, z) &&
        !lamps.some(([lx, lz]) => Math.max(Math.abs(lx - x), Math.abs(lz - z)) <= clearance) &&
        putAll([
          { block_type: plan.style.palette.lamp_post, x, z, dy: 0 },
          { block_type: "LANTERN", x, z, dy: 1 },
        ]);
      if (placed) {
        lamps.push([x, z]);
      }
      return placed;
    };
    const { min_x, min_z, max_x, max_z } = plan.square;
    for (const [x, z] of [[min_x, min_z], [max_x, min_z], [min_x, max_z], [max_x, max_z]] as const) {
      light(x, z, 0);
    }
    const runs = plan.roads.map((road) => ({ road, run: villageStreetRun(road) }));
    for (const { road, run } of runs) {
      if (road.kind === "main") {
        const mouth = run.start - run.step;
        for (const across of [run.low - 1, run.high + 1]) {
          light(...(run.axis === "x" ? ([mouth, across] as const) : ([across, mouth] as const)), 0);
        }
      }
    }
    for (const { run } of runs) {
      const length = Math.abs(run.end - run.start) + 1;
      let across = run.high + 1;
      for (let out = FIRST_LAMP - 1; out < length; out += spec.lamp_spacing) {
        for (const shift of LAMP_SHIFTS) {
          const along = run.start + run.step * Math.min(out + shift, length - 1);
          if (light(...(run.axis === "x" ? ([along, across] as const) : ([across, along] as const)), LAMP_CLEARANCE)) {
            break;
          }
        }
        across = across === run.high + 1 ? run.low - 1 : run.high + 1;
      }
    }
  },
};
