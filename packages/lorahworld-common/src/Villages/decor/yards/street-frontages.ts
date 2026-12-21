// street-frontages.ts
//
// The front fences of a village, a street's side at a time: whether a side
// is fenced, and with what, is rolled for all of it, so its houses' lines
// read as one, running on across the ground between neighbours. A few
// houses leave theirs open. Lamp posts, already standing in the row, are
// posts of it.

import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, IVillagePlan, TVillageCell } from "../../VillageLayout";
import type { TBoundaryAxis } from "./boundary-lines";
import { isVillageHome } from "./yard-kinds";
import { villageLotFrame } from "./lot-frame";

/** The widest gap between two fenced houses their line runs on across. */
export const FRONTAGE_MAX_BRIDGE = 7 as const satisfies number;
/** How likely a street's side is fenced, and a house along a fenced one. */
const SIDE_CHANCE = 0.85 as const satisfies number;
const HOUSE_CHANCE = { set_back: 0.95, on_the_street: 0.8 } as const satisfies Record<string, number>;

export interface IFrontageRun {
  readonly axis: TBoundaryAxis;
  readonly cells: readonly TVillageCell[];
  readonly lots: readonly IVillageLot[];
  /** The roll of the side of the street it runs along: the same for all its runs. */
  readonly material_roll: number;
}

interface IFrontageLot {
  readonly lot: IVillageLot;
  readonly from: number;
  readonly to: number;
}

/** The lots along each side of each street, in order along it. */
function streetSides(plan: IVillagePlan): { axis: TBoundaryAxis; row: number; lots: IFrontageLot[] }[] {
  const sides = new Map<string, { axis: TBoundaryAxis; row: number; lots: IFrontageLot[] }>();
  for (const lot of plan.buildings) {
    if (lot.kind !== "frontage") {
      continue;
    }
    const frame = villageLotFrame(lot);
    const a = frame.cell(frame.from - 1, frame.street_row);
    const b = frame.cell(frame.to + 1, frame.street_row);
    const axis = a[1] === b[1] ? "x" : "z";
    const [row, from, to] = axis === "x" ? [a[1], a[0], b[0]] : [a[0], a[1], b[1]];
    const key = `${axis}:${row}:${lot.rotation}`;
    const side = sides.get(key) ?? { axis, row, lots: [] };
    side.lots.push({ lot, from: Math.min(from, to), to: Math.max(from, to) });
    sides.set(key, side);
  }
  for (const side of sides.values()) {
    side.lots.sort((p, q) => p.from - q.from);
  }
  return [...sides.values()];
}

function isFronted(lot: IVillageLot, roll: number): boolean {
  return (
    lot.zone !== "core" && isVillageHome(lot) && roll < (lot.setback > 0 ? HOUSE_CHANCE.set_back : HOUSE_CHANCE.on_the_street)
  );
}

/** Every run of front fence of a village. */
export function planFrontageRuns(plan: IVillagePlan, random: TSeededRandom): IFrontageRun[] {
  const runs: IFrontageRun[] = [];
  for (const { axis, row, lots } of streetSides(plan)) {
    const fenced = random() < SIDE_CHANCE;
    const material_roll = random();
    let open: { from: number; to: number; lots: IVillageLot[] } | null = null;
    const close = (): void => {
      if (open) {
        const { from, to } = open;
        const cells = Array.from({ length: to - from + 1 }, (_, i): TVillageCell =>
          axis === "x" ? [from + i, row] : [row, from + i],
        );
        runs.push({ axis, cells, lots: open.lots, material_roll });
      }
      open = null;
    };
    for (const { lot, from, to } of lots) {
      if (!isFronted(lot, random()) || !fenced) {
        close();
        continue;
      }
      if (open && from - open.to > FRONTAGE_MAX_BRIDGE) {
        close();
      }
      open = open ? { from: open.from, to: Math.max(open.to, to), lots: [...open.lots, lot] } : { from, to, lots: [lot] };
    }
    close();
  }
  return runs;
}
