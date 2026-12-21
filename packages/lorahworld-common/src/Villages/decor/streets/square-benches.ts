// square-benches.ts
//
// The benches on a village's square, two stairs wide, set round the
// centrepiece looking on to it, off the line of every road across the
// square. Both halves rest on one cell, so a bench is never split.

import { blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import type { IVillageDecorBlock, IVillageDecorContext } from "../VillageDecor";
import type { IVillageStreetscape } from "./VillageStreetscape";
import { villageBuildingRect } from "../../village-building";
import { shuffled } from "../shuffled";
import { isBeforeStall } from "./stall-fronts";

/** Free cells between the centrepiece and a bench looking on to it. */
const BENCH_STANDOFF = 2 as const satisfies number;

/** From the start of one bench to the next it might stand beside: never end to end. */
const BENCH_SPACING = 3 as const satisfies number;
/** The most benches on one side of the centrepiece. */
const BENCHES_A_SIDE = 2 as const satisfies number;

/** A bench's two halves, the first at (x, z) and the other beside it, a sitter looking `facing`. */
export function benchBlocks(
  { plan }: Pick<IVillageDecorContext, "plan">,
  x: number,
  z: number,
  facing: BlockFacing,
): IVillageDecorBlock[] {
  const [dx, dz] = blockFacingStep(facing);
  const block_type = plan.style.palette.streets.bench;
  return [0, 1].map((i) => ({
    block_type,
    x: x + Math.abs(dz) * i,
    z: z + Math.abs(dx) * i,
    dy: 0,
    facing,
    rest_x: x,
    rest_z: z,
  }));
}

export function setSquareBenches(context: IVillageDecorContext, { benches }: IVillageStreetscape): void {
  const { spec, plan, random, usageAt, isNearVillager, putAll } = context;
  const rect = villageBuildingRect(plan.centrepiece);
  /** The cells a road carries on through, straight across the square. */
  const lane = spec.road_half_width + 1;
  const out = BENCH_STANDOFF + 1;
  const spots: IVillageDecorBlock[][] = [];
  for (let along = rect.min_x; along < rect.max_x; along += BENCH_SPACING) {
    spots.push(benchBlocks(context, along, rect.min_z - out, "south"), benchBlocks(context, along, rect.max_z + out, "north"));
  }
  for (let along = rect.min_z; along < rect.max_z; along += BENCH_SPACING) {
    spots.push(benchBlocks(context, rect.min_x - out, along, "east"), benchBlocks(context, rect.max_x + out, along, "west"));
  }
  let set = 0;
  const on_side = new Map<BlockFacing, number>();
  for (const bench of shuffled(spots, random)) {
    if (set >= benches) {
      return;
    }
    const { facing } = bench[0]!;
    const beside = on_side.get(facing!) ?? 0;
    const fits = beside < BENCHES_A_SIDE && bench.every(
      ({ x, z }) =>
        usageAt(x, z) === "square" &&
        Math.abs(x) > lane &&
        Math.abs(z) > lane &&
        !isNearVillager(x, z) &&
        !isBeforeStall(plan, x, z),
    );
    if (fits && putAll(bench)) {
      on_side.set(facing!, beside + 1);
      set++;
    }
  }
}
