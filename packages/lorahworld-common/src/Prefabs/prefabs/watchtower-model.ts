// watchtower-model.ts
//
// The watchtower, layer by layer (see `../voxel-model.ts`): a square tower
// of cobblestone with stone brick quoins, five blocks across, pierced with
// arrow slits, and on top of it a lookout platform of oak boards in a log
// rim jutting out a block all round, railed with fences between four log
// posts that carry a pyramid roof of stone stairs. Inside, a stair winds up
// round a stone pillar — eight steps, one a block higher than the last, all
// the way round — from beside the door in the south wall up through the
// platform. Columns run west to east, rows north to south.
//
// Each stair faces the side it is climbed from (its tread there, its step
// beyond), the corner ones too, so a body walks up the whole spiral without
// a jump. A player stands nearly three blocks tall, so the doorway is three
// high and the platform open over the last turn of the stair: nobody
// climbing knocks their head.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** A ring of the pyramid roof `inset` cells in from the platform's edge, at `n`/`s`/`w`/`e` stairs, brick corners. */
function roofRing(inset: number): string[] {
  const span: number = 7 - inset * 2;
  const pad: string = ".".repeat(inset);
  const edge = (stair: string): string => `${pad}B${stair.repeat(span - 2)}B${pad}`;
  const side: string = `${pad}w${".".repeat(span - 2)}e${pad}`;
  return [
    ...Array.from({ length: inset }, () => EMPTY_ROW),
    edge("n"),
    ...Array.from({ length: span - 2 }, () => side),
    edge("s"),
    ...Array.from({ length: inset }, () => EMPTY_ROW),
  ];
}

/** Only the platform's corner posts. */
const POSTS_LAYER: string[] = ["L.....L", ...Array.from({ length: 5 }, () => EMPTY_ROW), "L.....L"];

export const WATCHTOWER_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    B: { block_type: "STONE_BRICKS" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    f: { block_type: "OAK_FENCE" },
    n: { block_type: "STONE_STAIRS", facing: "north" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
  },
  layers: [
    // The floor inside the tower's foot, and the step before the door
    [EMPTY_ROW, ".BCCCB.", ".CPPPC.", ".CPPPC.", ".CPPPC.", ".BCCCB.", "...s..."],
    // The first stair in the north-west corner, the pillar, the door
    [EMPTY_ROW, ".BCCCB.", ".Cs..C.", ".C.C.C.", ".C...C.", ".BC.CB.", EMPTY_ROW],
    [EMPTY_ROW, ".BCCCB.", ".C.w.C.", ".C.C.C.", ".C...C.", ".BC.CB.", EMPTY_ROW],
    // ...arrow slits to the north, east and west, the doorway's top
    [EMPTY_ROW, ".BC.CB.", ".C..wC.", "...C...", ".C...C.", ".BC.CB.", EMPTY_ROW],
    [EMPTY_ROW, ".BCCCB.", ".C...C.", ".C.CnC.", ".C...C.", ".BCCCB.", EMPTY_ROW],
    // ...a slit to the south
    [EMPTY_ROW, ".BCCCB.", ".C...C.", ".C.C.C.", ".C..nC.", ".BC.CB.", EMPTY_ROW],
    [EMPTY_ROW, ".BC.CB.", ".C...C.", "...C...", ".C.e.C.", ".BCCCB.", EMPTY_ROW],
    [EMPTY_ROW, ".BCCCB.", ".C...C.", ".C.C.C.", ".Ce..C.", ".BCCCB.", EMPTY_ROW],
    // The platform in its log rim, open over the stairs' last turn, the
    // last stair coming up in it
    ["LLLLLLL", "LPPPPPL", "LPPPPPL", "LPsP.PL", "LP...PL", "LPPPPPL", "LLLLLLL"],
    // The railing between the corner posts
    ["LfffffL", ...Array.from({ length: 5 }, () => "f.....f"), "LfffffL"],
    POSTS_LAYER,
    POSTS_LAYER,
    // The pyramid roof
    roofRing(0),
    roofRing(1),
    roofRing(2),
    [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, "...B...", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
  ],
};
