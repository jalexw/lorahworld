// parkour-course-layout.ts
//
// The parkour test world's course: a row of obstacle stations built from
// solid blocks on flat ground at height 0, each in its own lane running east
// (+x), lanes stacked southward (+z) a few cells apart. Every station is
// sized against the player body (see `@/physics/collision`): a one-block
// hallway fits it, a two-block wall is out of a jump's reach, a three-block
// tunnel clears the default character but not the tallest.
//
// The layout is a pure function of nothing — fixed world coordinates, clear
// of the random spawn area around the origin — so tests can walk exact
// paths through it.

import {
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import type { BlockFacing } from "@/Blocks/block-facing";

/** The world x where every station's obstacle begins. */
export const PARKOUR_COURSE_START_X = 12 as const satisfies number;
/** Where a player lines up to take a station (world x, west of its start). */
export const PARKOUR_APPROACH_X = 9.5 as const satisfies number;

/** Every cell in the inclusive box [min, max]. */
function boxCells(
  min: BlockCellPosition,
  max: BlockCellPosition,
): BlockCellPosition[] {
  const cells: BlockCellPosition[] = [];
  for (let x = min[0]; x <= max[0]; x++) {
    for (let y = min[1]; y <= max[1]; y++) {
      for (let z = min[2]; z <= max[2]; z++) {
        cells.push([x, y, z]);
      }
    }
  }
  return cells;
}

interface IParkourStationBase {
  /** What the obstacle is and what it proves. */
  description: string;
  /** The lattice z cell of the lane; its centre line is `lane_z`. */
  lane_z_cell: number;
  /** World z of the lane's centre line. */
  lane_z: number;
  /** Where a player stands to take the obstacle. */
  start: [number, number, number];
  block_type: BlockType;
  cells: readonly BlockCellPosition[];
  /** A flight of stair blocks, all facing one way, if the station has one. */
  stairs?: {
    block_type: BlockType;
    facing: BlockFacing;
    cells: readonly BlockCellPosition[];
  };
}

export interface IParkourCourseLayout {
  /** A one-block step up: needs a jump, and a jump is enough. */
  ledge: IParkourStationBase & { face_x: number; top_y: number; far_x: number };
  /** A two-block wall: taller than any jump reaches. */
  wall: IParkourStationBase & { face_x: number };
  /** A staircase of one-block risers up to a landing three blocks high. */
  stairs: IParkourStationBase & { landing_x: number; top_y: number };
  /** A one-block-wide hallway between three-block walls. */
  hallway: IParkourStationBase & { min_x: number; max_x: number };
  /** The same hallway roofed over, three blocks clear. */
  tunnel: IParkourStationBase & {
    min_x: number;
    max_x: number;
    ceiling_y: number;
  };
  /**
   * A three-block pillar, a three-block gap, then a longer pillar to land
   * on (a sprinting jump carries about eight blocks).
   */
  gap: IParkourStationBase & {
    top_y: number;
    takeoff_x: number;
    landing_min_x: number;
    landing_max_x: number;
  };
  /** Two pillars touching only at a corner: no way through between them. */
  corner: IParkourStationBase & { pillar_a: BlockCellPosition; pillar_b: BlockCellPosition };
  /** A beam overhead, three blocks up: walk under it, don't climb it. */
  beam: IParkourStationBase & { beam_x: number; beam_bottom_y: number };
  /**
   * A flight of stone stairs — half-block treads and steps — on brick
   * supports, up to a landing three blocks high: walked, never jumped.
   */
  stone_stairs: IParkourStationBase & {
    /** World x of the first stair's front face. */
    face_x: number;
    landing_x: number;
    top_y: number;
  };
}

export type TParkourStationId = keyof IParkourCourseLayout;

function lane(lane_z_cell: number): { lane_z_cell: number; lane_z: number } {
  return { lane_z_cell, lane_z: lane_z_cell + 0.5 };
}

export function parkourCourseLayout(): IParkourCourseLayout {
  const x0: number = PARKOUR_COURSE_START_X;
  const approach = (z: number, y: number = 0): [number, number, number] => [
    PARKOUR_APPROACH_X,
    y,
    z,
  ];

  const ledgeLane = lane(2);
  const wallLane = lane(8);
  const stairsLane = lane(14);
  const hallwayLane = lane(20);
  const tunnelLane = lane(26);
  const gapLane = lane(32);
  const cornerLane = lane(38);
  const beamLane = lane(44);
  const stoneStairsLane = lane(50);
  const hallwayWalls = (z: number, length: number): BlockCellPosition[] => [
    ...boxCells([x0, 0, z - 1], [x0 + length - 1, 2, z - 1]),
    ...boxCells([x0, 0, z + 1], [x0 + length - 1, 2, z + 1]),
  ];
  const corner_a: BlockCellPosition = [x0 + 1, 0, cornerLane.lane_z_cell];
  const corner_b: BlockCellPosition = [x0 + 2, 0, cornerLane.lane_z_cell + 1];

  return {
    ledge: {
      description: "A one-block step up: walking stops at it, a jump climbs it.",
      ...ledgeLane,
      start: approach(ledgeLane.lane_z),
      block_type: "SANDSTONE",
      cells: boxCells([x0, 0, 0], [x0 + 3, 0, 4]),
      face_x: x0,
      top_y: 1,
      far_x: x0 + 4,
    },
    wall: {
      description: "A two-block wall across the lane: no jump clears it.",
      ...wallLane,
      start: approach(wallLane.lane_z),
      block_type: "STONE",
      cells: boxCells([x0, 0, 6], [x0, 1, 10]),
      face_x: x0,
    },
    stairs: {
      description:
        "One-block risers up to a landing three blocks high: a jump per step.",
      ...stairsLane,
      start: approach(stairsLane.lane_z),
      block_type: "MOSSY_STONE",
      cells: [
        ...boxCells([x0, 0, 13], [x0, 0, 15]),
        ...boxCells([x0 + 1, 0, 13], [x0 + 1, 1, 15]),
        ...boxCells([x0 + 2, 0, 13], [x0 + 5, 2, 15]),
      ],
      landing_x: x0 + 2,
      top_y: 3,
    },
    hallway: {
      description:
        "A one-block-wide hallway between three-block walls: the body fits, " +
        "and never passes into either wall.",
      ...hallwayLane,
      start: approach(hallwayLane.lane_z),
      block_type: "STONE",
      cells: hallwayWalls(hallwayLane.lane_z_cell, 8),
      min_x: x0,
      max_x: x0 + 8,
    },
    tunnel: {
      description:
        "The hallway roofed over three blocks up: the default character " +
        "walks through, a taller one does not fit, and a jump inside bumps " +
        "its head.",
      ...tunnelLane,
      start: approach(tunnelLane.lane_z),
      block_type: "WOOD_LOG",
      cells: [
        ...hallwayWalls(tunnelLane.lane_z_cell, 8),
        ...boxCells(
          [x0, 3, tunnelLane.lane_z_cell - 1],
          [x0 + 7, 3, tunnelLane.lane_z_cell + 1],
        ),
      ],
      min_x: x0,
      max_x: x0 + 8,
      ceiling_y: 3,
    },
    gap: {
      description:
        "Three-block pillars three blocks apart: a running jump crosses, " +
        "walking off the edge drops into the pit between them.",
      ...gapLane,
      start: [x0 - 1.5, 3, gapLane.lane_z],
      block_type: "SANDSTONE",
      cells: [
        ...boxCells([x0 - 2, 0, 31], [x0 + 1, 2, 33]),
        ...boxCells([x0 + 5, 0, 31], [x0 + 12, 2, 33]),
      ],
      top_y: 3,
      takeoff_x: x0 + 2,
      landing_min_x: x0 + 5,
      landing_max_x: x0 + 13,
    },
    corner: {
      description:
        "Two three-block pillars touching only at a corner: the body cannot " +
        "squeeze diagonally between them.",
      ...cornerLane,
      // In the open cell the two pillars flank
      start: [corner_b[0] + 0.5, 0, corner_a[2] + 0.5],
      block_type: "STONE",
      cells: [
        ...boxCells(corner_a, [corner_a[0], 2, corner_a[2]]),
        ...boxCells(corner_b, [corner_b[0], 2, corner_b[2]]),
      ],
      pillar_a: corner_a,
      pillar_b: corner_b,
    },
    beam: {
      description:
        "A beam across the lane three blocks up: the default character " +
        "walks under it; the tallest must go around.",
      ...beamLane,
      start: approach(beamLane.lane_z),
      block_type: "WOOD_LOG",
      cells: boxCells([x0 + 2, 3, 42], [x0 + 2, 3, 46]),
      beam_x: x0 + 2,
      beam_bottom_y: 3,
    },
    stone_stairs: {
      description:
        "A flight of stone stairs climbing east to a landing three blocks " +
        "up: every tread and step is half a block, so walking takes a " +
        "player up and down it without a jump.",
      ...stoneStairsLane,
      start: approach(stoneStairsLane.lane_z),
      block_type: "STONE_BRICKS",
      cells: [
        // The supports under the second and third stairs, then the landing
        ...boxCells([x0 + 1, 0, 49], [x0 + 1, 0, 51]),
        ...boxCells([x0 + 2, 0, 49], [x0 + 2, 1, 51]),
        ...boxCells([x0 + 3, 0, 49], [x0 + 5, 2, 51]),
      ],
      stairs: {
        block_type: "STONE_STAIRS",
        // Low treads towards the approach, so the flight climbs away east
        facing: "west",
        cells: [0, 1, 2].flatMap((k) => boxCells([x0 + k, k, 49], [x0 + k, k, 51])),
      },
      face_x: x0,
      landing_x: x0 + 3,
      top_y: 3,
    },
  };
}

/** Every block a station is built of: its cells, then its stairs. */
export function parkourStationBlocks(
  station: Pick<IParkourStationBase, "block_type" | "cells" | "stairs">,
): WorldBlockDefinition[] {
  const { stairs } = station;
  return [
    ...station.cells.map((cell) => createWorldBlock(station.block_type, cell)),
    ...(stairs?.cells ?? []).map((cell) =>
      createWorldBlock(stairs!.block_type, cell, { facing: stairs!.facing }),
    ),
  ];
}

/** Every station, in course order. */
export function listParkourStations(): readonly (IParkourStationBase & {
  id: TParkourStationId;
})[] {
  const layout = parkourCourseLayout();
  return (Object.keys(layout) as TParkourStationId[]).map((id) => ({
    ...layout[id],
    id,
  }));
}
