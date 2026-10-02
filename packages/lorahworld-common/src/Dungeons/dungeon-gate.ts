// dungeon-gate.ts
//
// The arch a dungeon rift stands in — the same in the overworld (the way in)
// and in a cleared dungeon (the way out): three blocks wide and three tall,
// rift stone round a rift two blocks tall, so a player walks straight
// through it. `anchor` is the rift's bottom cell, resting on the ground;
// `axis` is the one the arch spans, so players pass through along the
// other.
//
//     y=2   G G G
//     y=1   G P G        G = DUNGEON_GATE (rift stone)
//     y=0   G P G        P = DUNGEON_PORTAL (the rift)

import {
  blockCellCenter,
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

/** How tall the arch stands, and how tall the rift inside it is. */
export const DUNGEON_GATE_HEIGHT = 3 as const satisfies number;
export const DUNGEON_GATE_RIFT_HEIGHT = 2 as const satisfies number;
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

/** The cell `along` cells across the arch and `up` above the anchor. */
function gateCell(plan: IDungeonGatePlan, along: number, up: number): BlockCellPosition {
  const [x, y, z] = plan.anchor;
  return plan.axis === "x" ? [x + along, y + up, z] : [x, y + up, z + along];
}

/** Every cell of the arch, rift stone and rift alike. */
export function dungeonGateLayout(plan: IDungeonGatePlan): IDungeonGateCell[] {
  const cells: IDungeonGateCell[] = [];
  for (let up = 0; up < DUNGEON_GATE_HEIGHT; up++) {
    for (const along of [-1, 0, 1]) {
      const isRift: boolean = along === 0 && up < DUNGEON_GATE_RIFT_HEIGHT;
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
  return [-1, 0, 1].map((along) => {
    const [x, , z] = gateCell(plan, along, 0);
    return [x, z];
  });
}

/** The columns in front of and behind the rift, where players step through. */
export function dungeonGateApproaches(plan: IDungeonGatePlan): [x: number, z: number][] {
  const [x, , z] = plan.anchor;
  return plan.axis === "x"
    ? [[x, z - 1], [x, z + 1]]
    : [[x - 1, z], [x + 1, z]];
}

/** The column a player coming back through this rift stands in. */
export function dungeonGateArrivalColumn(plan: IDungeonGatePlan): [x: number, z: number] {
  const [x, , z] = plan.anchor;
  return plan.axis === "x"
    ? [x, z + DUNGEON_GATE_ARRIVAL_DISTANCE]
    : [x + DUNGEON_GATE_ARRIVAL_DISTANCE, z];
}

/** Where a player coming back through this rift stands (on its ground). */
export function dungeonGateArrivalPosition(
  plan: IDungeonGatePlan,
): [x: number, y: number, z: number] {
  const [x, z] = dungeonGateArrivalColumn(plan);
  return [blockCellCenter(x), plan.anchor[1], blockCellCenter(z)];
}
