// castle-walls.ts
//
// Raises a planned castle's walls on its grid: the cavern's rim round the
// map (when it stands in one), the crenellated curtain wall with a tower at each corner and more
// along its flanks, the gatehouse's twin towers astride the gate, the
// cross walls between the courtyards (each with its gate), and the keep —
// taller still, a turret at each corner — with its door, its throne room
// and the two rows of pillars down the hall. Every wall stands on the
// floor and nothing overhangs (mobs see the world as a heightfield, so a
// lintel over a gate would wall it off for them).

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IDungeonWallColumn } from "../dungeon-layout-features";
import type { ICastleShapeSpec } from "./CastleLayoutSpec";
import {
  buildCastleWall,
  carveCastleFloor,
  setCastleWall,
  type ICastleGrid,
  type ITileRect,
} from "./castle-geometry";
import { CASTLE_GATE_WIDTH, CASTLE_WALL_THICKNESS, type ICastlePlan } from "./castle-plan";

/**
 * A corner tower's footprint, and a flank tower's (wall included, jutting
 * into the courtyard), unless the spec sizes them.
 */
const CORNER_TOWER_SIZE = 4 as const satisfies number;
const FLANK_TOWER_SIZE = 3 as const satisfies number;

type TTowerSpec = Pick<ICastleShapeSpec, "corner_tower_size" | "flank_tower_size">;
/** Rows between the towers along the flanks (inclusive range). */
const FLANK_TOWER_SPACING = [7, 10] as const satisfies readonly [number, number];

/**
 * Where a gate `CASTLE_GATE_WIDTH` wide, centred on `col`, cuts through a
 * wall `depth` rows thick from `row`.
 */
function gateThrough(col: number, row: number, depth: number): ITileRect {
  return {
    col: col - Math.floor(CASTLE_GATE_WIDTH / 2),
    row,
    width: CASTLE_GATE_WIDTH,
    depth,
  };
}

/** The castle's gate: through the middle of the curtain wall's south side, the wall's thickness deep. */
export function castleGateRect(plan: ICastlePlan): ITileRect {
  const T: number = plan.curtain_thickness;
  return gateThrough(plan.gate_col, plan.castle.row + plan.castle.depth - T, T);
}

function buildRim(grid: ICastleGrid, rim: IDungeonWallColumn): void {
  for (let col = 0; col < grid.width; col++) {
    setCastleWall(grid, col, 0, rim);
    setCastleWall(grid, col, grid.depth - 1, rim);
  }
  for (let row = 0; row < grid.depth; row++) {
    setCastleWall(grid, 0, row, rim);
    setCastleWall(grid, grid.width - 1, row, rim);
  }
}

function buildCurtainWall(grid: ICastleGrid, plan: ICastlePlan, wall: IDungeonWallColumn): void {
  const T: number = plan.curtain_thickness;
  const { castle } = plan;
  const strips: ITileRect[] = [
    { col: castle.col, row: castle.row, width: castle.width, depth: T },
    { col: castle.col, row: castle.row + castle.depth - T, width: castle.width, depth: T },
    { col: castle.col, row: castle.row, width: T, depth: castle.depth },
    { col: castle.col + castle.width - T, row: castle.row, width: T, depth: castle.depth },
  ];
  for (const strip of strips) {
    buildCastleWall(grid, strip, wall, castle);
  }
}

function buildTowers(
  grid: ICastleGrid,
  plan: ICastlePlan,
  tower: IDungeonWallColumn,
  sizes: TTowerSpec,
  random: TSeededRandom,
): void {
  const { castle } = plan;
  const right: number = castle.col + castle.width;
  const bottom: number = castle.row + castle.depth;
  const C: number = sizes.corner_tower_size ?? CORNER_TOWER_SIZE;
  for (const [col, row] of [
    [castle.col, castle.row],
    [right - C, castle.row],
    [castle.col, bottom - C],
    [right - C, bottom - C],
  ] as const) {
    buildCastleWall(grid, { col, row, width: C, depth: C }, tower);
  }
  // Along both flanks, between the corner towers, jutting a tile inward
  const F: number = sizes.flank_tower_size ?? FLANK_TOWER_SIZE;
  let row: number = castle.row + C + integerInRange(FLANK_TOWER_SPACING, random());
  while (row + F <= bottom - C - 2) {
    buildCastleWall(grid, { col: castle.col, row, width: F, depth: F }, tower);
    buildCastleWall(grid, { col: right - F, row, width: F, depth: F }, tower);
    row += F + integerInRange(FLANK_TOWER_SPACING, random());
  }
  // The gatehouse: a tower either side of the gate, jutting into the first courtyard
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  for (const col of [plan.gate_col - half - F, plan.gate_col + half + 1]) {
    buildCastleWall(grid, { col, row: bottom - F, width: F, depth: F }, tower);
  }
  carveCastleFloor(grid, castleGateRect(plan));
}

function buildCrossWalls(grid: ICastleGrid, plan: ICastlePlan, wall: IDungeonWallColumn): void {
  plan.cross_walls.forEach((cross, index) => {
    // A little lower than the curtain wall, crenellated both sides
    buildCastleWall(grid, cross, { ...wall, height: Math.max(3, wall.height - 1) });
    carveCastleFloor(grid, gateThrough(plan.wards[index + 1]!.gate_col, cross.row, cross.depth));
  });
}

function buildKeep(grid: ICastleGrid, plan: ICastlePlan, keep: IDungeonWallColumn): void {
  const T: number = CASTLE_WALL_THICKNESS;
  const rect: ITileRect = plan.keep;
  buildCastleWall(grid, rect, keep);
  // A turret on each corner, standing above the battlements
  const right: number = rect.col + rect.width - T;
  const bottom: number = rect.row + rect.depth - T;
  for (const [col, row] of [
    [rect.col, rect.row],
    [right, rect.row],
    [rect.col, bottom],
    [right, bottom],
  ] as const) {
    buildCastleWall(grid, { col, row, width: T, depth: T }, { ...keep, height: keep.height + 2 });
  }
  carveCastleFloor(grid, plan.throne_room);
  carveCastleFloor(grid, gateThrough(plan.gate_col, bottom, T));
}

/** Column offset of the hall's two rows of pillars from its centre line. */
export function throneRoomPillarOffset(plan: Pick<ICastlePlan, "throne_room">): number {
  return Math.max(3, Math.floor(plan.throne_room.width / 2) - 2);
}

/** The pillars down the throne room: every third row from the doors to just short of the throne. */
export function throneRoomPillars(plan: Pick<ICastlePlan, "throne_room" | "gate_col" | "throne">): [number, number][] {
  const offset: number = throneRoomPillarOffset(plan);
  const pillars: [number, number][] = [];
  const room = plan.throne_room;
  for (let row = room.row + room.depth - 3; row >= plan.throne[1] + 2; row -= 3) {
    pillars.push([plan.gate_col - offset, row], [plan.gate_col + offset, row]);
  }
  return pillars;
}

export function buildCastleWalls(
  grid: ICastleGrid,
  plan: ICastlePlan,
  spec: Pick<
    ICastleShapeSpec,
    "tower_height" | "keep_height" | "rim_wall" | "corner_tower_size" | "flank_tower_size"
  >,
  wall: IDungeonWallColumn,
  random: TSeededRandom,
): void {
  const tower: IDungeonWallColumn = { ...wall, height: spec.tower_height };
  const keep: IDungeonWallColumn = { ...wall, height: spec.keep_height };
  if (spec.rim_wall) {
    buildRim(grid, spec.rim_wall);
  }
  buildCurtainWall(grid, plan, wall);
  buildTowers(grid, plan, tower, spec, random);
  buildCrossWalls(grid, plan, wall);
  buildKeep(grid, plan, keep);
  for (const [col, row] of throneRoomPillars(plan)) {
    setCastleWall(grid, col, row, keep);
  }
}
