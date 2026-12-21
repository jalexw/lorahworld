// boundaries.ts
//
// What bounds a village's yards: the front fences along its streets, a side
// of a street at a time (`street-frontages.ts`), then the back yards of its
// homes (`back-yards.ts`) — two sides and a back with a gate left in them —
// in its style's fence or wall, or a hedge. Nothing in its core, where the
// houses stand hard on the street, and not every home beyond it.
//
// A fence's rails run only between posts at one level, and off a building's
// level cell the ground may step (a pass cannot see where): a line breaks
// there now and then, which is why the styles with fences hedge more of
// their back yards (`IVillageYardPalette.back_hedges`).

import type { BlockType } from "@/Blocks/BlockType";
import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, TVillageCell } from "../../VillageLayout";
import type { TVillageZone } from "../../VillageSpec";
import type { IVillageDecorContext, IVillageDecorPass } from "../VillageDecor";
import { BoundaryLines } from "./boundary-lines";
import { lotAxes, planBackYard } from "./back-yards";
import { villageLotFrame, type IVillageLotFrame } from "./lot-frame";
import { planFrontageRuns } from "./street-frontages";
import { isVillageHome } from "./yard-kinds";

/** How likely a home's back yard is enclosed, by its zone. */
const BACK_YARD_CHANCE = { core: 0, inner: 0.7, outer: 0.85 } as const satisfies Record<TVillageZone, number>;
/** How many rows deep one runs, where there is room. */
const BACK_YARD_DEPTH = [4, 7] as const satisfies readonly [number, number];
/** How likely a home without one is bounded down its sides: both, from its front fence back, or else a hedge down one. */
const SIDES_CHANCE = 0.6 as const satisfies number;

/** The cells of a column of a lot, from one row back to another. */
function column(frame: IVillageLotFrame, along: number, from_row: number, to_row: number): TVillageCell[] {
  return Array.from({ length: from_row - to_row + 1 }, (_, i) => frame.cell(along, from_row - i));
}

/** The cells of a row of a lot, from one column to another. */
function row(frame: IVillageLotFrame, out: number, from: number, to: number): TVillageCell[] {
  return Array.from({ length: to - from + 1 }, (_, i) => frame.cell(from + i, out));
}

/** Whether the ground beside a house is a passage between it and the next: too tight to run a line down. */
function isPassage({ usageAt }: IVillageDecorContext, frame: IVillageLotFrame, side: -1 | 1): boolean {
  const edge = side < 0 ? frame.from : frame.to;
  return Array.from({ length: frame.depth }, (_, i) => -i).some((out) =>
    [2, 3].some((off) => usageAt(...frame.cell(edge + side * off, out)) === "building"),
  );
}

function encloseBackYard(
  context: IVillageDecorContext,
  lines: BoundaryLines,
  frame: IVillageLotFrame,
  block_type: BlockType,
  has_front: boolean,
): boolean {
  const { random, usageAt, isFree } = context;
  const { from, to, depth, street_row, cell } = frame;
  const axes = lotAxes(frame);
  const yard = planBackYard(frame, integerInRange(BACK_YARD_DEPTH, random()), {
    isOpen: (x, z) => usageAt(x, z) === "unbuilt" && isFree(x, z),
    hasLine: (x, z, axis) => lines.has(x, z, axis),
  });
  if (!yard) {
    return false;
  }
  const gate_side = random() < 0.5 ? -1 : 1;
  const rear = 1 - depth;
  for (const side of [-1, 1] as const) {
    const at = side < 0 ? yard.left : yard.right;
    const edge = side < 0 ? from - 1 : to + 1;
    const start = has_front && at === edge && !isPassage(context, frame, side) ? street_row : rear;
    // The way in: a gap by the house's back corner
    const gate = side === gate_side ? cell(at, -depth - 1) : null;
    const line = column(frame, at, start, yard.back_row);
    const cut = gate ? line.findIndex(([x, z]) => x === gate[0] && z === gate[1]) : -1;
    if (at !== edge) {
      lines.lay(side < 0 ? row(frame, rear, at, edge) : row(frame, rear, edge, at), axes.along, block_type);
    }
    lines.lay(cut < 0 ? line : line.slice(0, cut), axes.out, block_type);
    if (cut >= 0) {
      lines.lay(line.slice(cut + 1), axes.out, block_type);
    }
  }
  lines.lay(row(frame, yard.back_row, yard.left, yard.right), axes.along, block_type);
  return true;
}

export const YARD_BOUNDARIES_PASS: IVillageDecorPass = {
  pass_id: "yard_boundaries",
  run(context) {
    const { plan, random } = context;
    const { yard_boundary, hedge, yards } = plan.style.palette;
    const lines = new BoundaryLines(context);
    const fronted = new Set<IVillageLot>();
    for (const run of planFrontageRuns(plan, random)) {
      lines.lay(run.cells, run.axis, run.material_roll < yards.front_hedges ? hedge : yard_boundary);
      run.lots.forEach((lot) => fronted.add(lot));
    }
    for (const lot of plan.buildings) {
      if (!isVillageHome(lot) || lot.zone === "core") {
        continue;
      }
      const frame = villageLotFrame(lot);
      const block_type = random() < yards.back_hedges ? hedge : yard_boundary;
      const { from, to, depth, street_row } = frame;
      // A home behind the streets has no line to share: its own closes its yard
      const has_front = fronted.has(lot) || lot.kind === "back";
      if (random() < BACK_YARD_CHANCE[lot.zone] && encloseBackYard(context, lines, frame, block_type, has_front)) {
        if (lot.kind === "back") {
          lines.lay(row(frame, 1, from - 1, to + 1), lotAxes(frame).along, block_type);
        }
      } else if (random() < SIDES_CHANCE) {
        const is_fronted = fronted.has(lot);
        const sides = is_fronted ? ([-1, 1] as const) : ([random() < 0.5 ? -1 : 1] as const);
        for (const side of sides.filter((side) => !isPassage(context, frame, side))) {
          const cells = column(frame, side < 0 ? from - 1 : to + 1, is_fronted ? street_row : 0, -depth);
          lines.lay(cells, lotAxes(frame).out, is_fronted ? block_type : hedge);
        }
      }
    }
  },
};
