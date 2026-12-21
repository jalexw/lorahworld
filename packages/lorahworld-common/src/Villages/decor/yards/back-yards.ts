// back-yards.ts
//
// Where a home's back yard lies: the open ground behind it, as wide as its
// lot and as deep as there is room for, up to what is asked — stopping at
// a neighbour's line to share it, and short of a neighbour's own ground.
// Pure in what it is told of the cells.

import type { TVillageCell } from "../../VillageLayout";
import type { TBoundaryAxis } from "./boundary-lines";
import type { IVillageLotFrame } from "./lot-frame";

/** Fewer rows than this between a house and its back line is no yard. */
export const BACK_YARD_MIN_DEPTH = 2 as const satisfies number;

export interface IBackYard {
  /** The columns its side lines run in, in the lot's frame. */
  readonly left: number;
  readonly right: number;
  /** The row its back line runs in, and how many rows lie between it and the house. */
  readonly back_row: number;
  readonly depth: number;
}

export interface IBackYardGround {
  /** Whether a cell is the land's own ground, in the village and with nothing in it. */
  isOpen(x: number, z: number): boolean;
  hasLine(x: number, z: number, axis: TBoundaryAxis): boolean;
}

/** The axis a run of cells along the lot's front lies on, and one out from it. */
export function lotAxes(frame: IVillageLotFrame): { along: TBoundaryAxis; out: TBoundaryAxis } {
  return frame.lot.rotation % 2 === 0 ? { along: "x", out: "z" } : { along: "z", out: "x" };
}

/** Whether most of a run of cells is a line already. */
function isLined(cells: readonly TVillageCell[], axis: TBoundaryAxis, ground: IBackYardGround): boolean {
  return cells.filter(([x, z]) => ground.hasLine(x, z, axis)).length * 2 > cells.length;
}

export function planBackYard(frame: IVillageLotFrame, max_depth: number, ground: IBackYardGround): IBackYard | null {
  const { from, to, depth: house_depth, cell } = frame;
  const { along, out } = lotAxes(frame);
  const row = (at: number): TVillageCell[] =>
    Array.from({ length: to - from + 3 }, (_, i) => cell(from - 1 + i, at));
  const column = (at: number, back_row: number): TVillageCell[] =>
    Array.from({ length: -house_depth - back_row + 1 }, (_, i) => cell(at, -house_depth - i));
  let back_row: number = -house_depth;
  for (let step = 1; step <= max_depth + 2; step++) {
    const cells = row(-house_depth - step);
    if (isLined(cells, along, ground)) {
      back_row = -house_depth - step;
      break;
    }
    // Past the depth asked for, only a line there is to share is worth going on to
    const is_open = cells.every(([x, z]) => ground.isOpen(x, z) || ground.hasLine(x, z, out));
    if (!is_open) {
      break;
    }
    if (step <= max_depth) {
      back_row = -house_depth - step;
    }
  }
  const depth = -house_depth - back_row + 1;
  if (depth - 1 < BACK_YARD_MIN_DEPTH) {
    return null;
  }
  // A neighbour's line a cell or two over serves as this side's too
  const side = (edge: number, step: number): number =>
    [edge, edge + step, edge + step * 2].find((at) => isLined(column(at, back_row), out, ground)) ?? edge;
  return { left: side(from - 1, -1), right: side(to + 1, 1), back_row, depth: depth - 1 };
}
