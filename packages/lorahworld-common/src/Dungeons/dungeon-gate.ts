// dungeon-gate.ts
//
// The arch a dungeon rift stands in — the same in the overworld (the way in)
// and in a cleared dungeon (the way out): rift stone round a rift two blocks
// wide and four tall. The rift stone is solid, so the rift is what a body
// walks through: four blocks clear the tallest character any rig style
// builds standing (see the gate test). `anchor` is the rift's bottom cell
// at one end, resting on the ground; the rift runs from there along `axis`
// (the one the arch spans), so players pass through along the other.
//
//     y=4   G G G G
//     y=3   G P P G
//     y=2   G P P G        G = DUNGEON_GATE (rift stone)
//     y=1   G P P G        P = DUNGEON_PORTAL (the rift)
//     y=0   G P P G
//    along -1 0 1 2        (0 = the anchor's column)

import {
  BLOCK_SIZE,
  blockCellCenter,
  blockCellMinCorner,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import type { WorldId } from "@/WorldDefinition";

export const DUNGEON_GATE_AXES = ["x", "z"] as const satisfies readonly string[];
export type DungeonGateAxis = (typeof DUNGEON_GATE_AXES)[number];

export interface IDungeonGatePlan {
  readonly anchor: BlockCellPosition;
  readonly axis: DungeonGateAxis;
}

/** How wide and tall the rift inside the arch is, in blocks. */
export const DUNGEON_GATE_RIFT_WIDTH = 2 as const satisfies number;
export const DUNGEON_GATE_RIFT_HEIGHT = 4 as const satisfies number;
/** How wide and tall the whole arch stands: the rift plus its rift stone rim. */
export const DUNGEON_GATE_WIDTH = DUNGEON_GATE_RIFT_WIDTH + 2;
export const DUNGEON_GATE_HEIGHT = DUNGEON_GATE_RIFT_HEIGHT + 1;
/**
 * How many cells in front of the rift a player returning through it from
 * the other side stands — clear of the arch, so they do not step straight
 * back in.
 */
export const DUNGEON_GATE_ARRIVAL_DISTANCE = 2 as const satisfies number;

export interface IDungeonGateCell {
  readonly cell: BlockCellPosition;
  readonly block_type: Extract<BlockType, "DUNGEON_GATE" | "DUNGEON_PORTAL">;
}

/** The `along` offsets of the rift's own columns (0 is the anchor's). */
function riftColumnOffsets(): number[] {
  return Array.from({ length: DUNGEON_GATE_RIFT_WIDTH }, (_, along) => along);
}

/** The `along` offsets of every column of the arch, rim included. */
function gateColumnOffsets(): number[] {
  return Array.from({ length: DUNGEON_GATE_WIDTH }, (_, i) => i - 1);
}

/**
 * The cell `along` cells across the arch from the anchor, `up` above it and
 * `out` in front of it (behind, if negative).
 */
function gateCell(
  plan: IDungeonGatePlan,
  along: number,
  up: number,
  out: number = 0,
): BlockCellPosition {
  const [x, y, z] = plan.anchor;
  return plan.axis === "x"
    ? [x + along, y + up, z + out]
    : [x + out, y + up, z + along];
}

function gateColumn(
  plan: IDungeonGatePlan,
  along: number,
  out: number = 0,
): [x: number, z: number] {
  const [x, , z] = gateCell(plan, along, 0, out);
  return [x, z];
}

/** Every cell of the arch, rift stone and rift alike. */
export function dungeonGateLayout(plan: IDungeonGatePlan): IDungeonGateCell[] {
  const cells: IDungeonGateCell[] = [];
  for (let up = 0; up < DUNGEON_GATE_HEIGHT; up++) {
    for (const along of gateColumnOffsets()) {
      const isRift: boolean =
        along >= 0 &&
        along < DUNGEON_GATE_RIFT_WIDTH &&
        up < DUNGEON_GATE_RIFT_HEIGHT;
      cells.push({
        cell: gateCell(plan, along, up),
        block_type: isRift ? "DUNGEON_PORTAL" : "DUNGEON_GATE",
      });
    }
  }
  return cells;
}

/** The arch's blocks, its rift leading to `destination`. */
export function dungeonGateBlocks(
  plan: IDungeonGatePlan,
  destination: WorldId,
): WorldBlockDefinition[] {
  return dungeonGateLayout(plan).map(({ cell, block_type }) =>
    block_type === "DUNGEON_PORTAL"
      ? createWorldBlock(block_type, cell, { portal_destination: destination })
      : createWorldBlock(block_type, cell),
  );
}

/** The ground columns the arch stands on: [x, z] of each. */
export function dungeonGateFootprint(plan: IDungeonGatePlan): [x: number, z: number][] {
  return gateColumnOffsets().map((along) => gateColumn(plan, along));
}

/** The columns in front of and behind the rift, where players step through. */
export function dungeonGateApproaches(plan: IDungeonGatePlan): [x: number, z: number][] {
  return [-1, 1].flatMap((out) =>
    riftColumnOffsets().map((along) => gateColumn(plan, along, out)),
  );
}

/** The columns a player coming back through this rift stands across. */
export function dungeonGateArrivalColumns(plan: IDungeonGatePlan): [x: number, z: number][] {
  return riftColumnOffsets().map((along) =>
    gateColumn(plan, along, DUNGEON_GATE_ARRIVAL_DISTANCE),
  );
}

/** World x and z of the middle of the rift, seen from above. */
export function dungeonGateRiftMiddle(plan: IDungeonGatePlan): [x: number, z: number] {
  const [x, , z] = plan.anchor;
  const middle = (cell: number): number =>
    blockCellMinCorner(cell) + (DUNGEON_GATE_RIFT_WIDTH * BLOCK_SIZE) / 2;
  return plan.axis === "x"
    ? [middle(x), blockCellCenter(z)]
    : [blockCellCenter(x), middle(z)];
}

/**
 * Where a player coming back through this rift stands (on its ground):
 * square in front of the rift's middle.
 */
export function dungeonGateArrivalPosition(
  plan: IDungeonGatePlan,
): [x: number, y: number, z: number] {
  const [x, z] = dungeonGateRiftMiddle(plan);
  return plan.axis === "x"
    ? [x, plan.anchor[1], z + DUNGEON_GATE_ARRIVAL_DISTANCE * BLOCK_SIZE]
    : [x + DUNGEON_GATE_ARRIVAL_DISTANCE * BLOCK_SIZE, plan.anchor[1], z];
}
