// stone-house-model.ts
//
// The stone house, layer by layer (see `../voxel-model.ts`): a two-storey
// house nine blocks by seven, its ground floor of cobblestone with stone
// brick quoins, its upper storey timber-framed in oak planks and logs, under
// a long roof of stone stairs that slopes to the north and south from a
// brick ridge. The door is in the middle of the south front, up a stone
// step, with a window either side of it. Downstairs a campfire burns in a
// hearth in the west gable, its chimney rising outside the wall past the
// ridge, with a rug before it, a workbench and a chest; a flight of stairs
// two wide climbs along the north wall, from the east end westwards, to the
// upper floor — open over it, so nobody climbing knocks their head, and
// railed off with fences — where a chest, a rug and an alchemy table stand
// beside a bookshelf, a little study. The rugs are woven.
// The doorway and every room are three blocks high, as a player stands. Columns run west to east (the chimney, then
// x - 4 .. x + 4 of the house's own walls), rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A layer with only the chimney standing in it, outside the west gable. */
const CHIMNEY_LAYER: string[] = [...repeat(EMPTY_ROW, 4), "C..........", ...repeat(EMPTY_ROW, 4)];

export const STONE_HOUSE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    B: { block_type: "STONE_BRICKS" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    n: { block_type: "STONE_STAIRS", facing: "north" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    // The flight up to the upper floor, climbed westwards
    E: { block_type: "STONE_STAIRS", facing: "east" },
    F: { block_type: "CAMPFIRE" },
    x: { block_type: "CHEST", facing: "west" },
    k: { block_type: "CHEST", facing: "east" },
    W: { block_type: "WORKBENCH" },
    A: { block_type: "ALCHEMY_TABLE" },
    r: { block_type: "WOVEN_RUG" },
    K: { block_type: "BOOKSHELF" },
    f: { block_type: "OAK_FENCE" },
    o: { block_type: "ROSE" },
    t: { block_type: "TULIP" },
  },
  layers: [
    // The ground floor: planks inside a cobblestone footing, the chimney's
    // foot, the step before the door and its flowers
    [
      EMPTY_ROW,
      ".BCCCCCCCB.",
      ...repeat(".CPPPPPPPC.", 2),
      "CCPPPPPPPC.",
      ...repeat(".CPPPPPPPC.", 2),
      ".BCCCCCCCB.",
      "....ost....",
    ],
    // The ground floor's walls: the hearth, the rug, the workbench and the
    // chest, the foot of the stairs, the door
    [
      EMPTY_ROW,
      ".BCCCCCCCB.",
      ".C.....E.C.",
      ".C.rr..E.C.",
      "CF.rr....C.",
      ".C.rr...WC.",
      ".C......xC.",
      ".BCCC.CCCB.",
      EMPTY_ROW,
    ],
    // ...the windows, and the next stair
    [
      EMPTY_ROW,
      ".BC.CCC.CB.",
      ".C....E..C.",
      ".C....E..C.",
      "CC.........",
      ".C.......C.",
      ".C.......C.",
      ".BC.C.C.CB.",
      EMPTY_ROW,
    ],
    // ...the top course, over the windows and beside the door
    [
      EMPTY_ROW,
      ".BCCCCCCCB.",
      ".C...E...C.",
      ".C...E...C.",
      "CC.......C.",
      ...repeat(".C.......C.", 2),
      ".BCCC.CCCB.",
      EMPTY_ROW,
    ],
    // The upper floor on its oak sill, open over the stairs
    [
      EMPTY_ROW,
      ".LLLLLLLLL.",
      ".LPPE....L.",
      ".LPPE....L.",
      "CLPPPPPPPL.",
      ...repeat(".LPPPPPPPL.", 2),
      ".LLLLLLLLL.",
      EMPTY_ROW,
    ],
    // The upper storey's walls: the fences round the stairwell, a rug, a
    // chest, and the alchemy table beside a bookshelf
    [
      EMPTY_ROW,
      ".LPPPLPPPL.",
      ".P.......P.",
      ".P.......P.",
      "CL..fffffL.",
      ".P.rr....P.",
      ".Pk...AK.P.",
      ".LPPPLPPPL.",
      EMPTY_ROW,
    ],
    // ...the windows
    [
      EMPTY_ROW,
      ".LP.PLP.PL.",
      ".P.......P.",
      EMPTY_ROW,
      "CL.......L.",
      EMPTY_ROW,
      ".P.......P.",
      ".LP.PLP.PL.",
      EMPTY_ROW,
    ],
    // ...and the beam round under the eaves
    [
      EMPTY_ROW,
      ".LLLLLLLLL.",
      ...repeat(".L.......L.", 2),
      "CL.......L.",
      ...repeat(".L.......L.", 2),
      ".LLLLLLLLL.",
      EMPTY_ROW,
    ],
    // The roof, a course of stairs in from the eaves each layer, the
    // gables boarded up between them and the rafters planked under them
    [
      ".nnnnnnnnn.",
      ".PPPPPPPPP.",
      ...repeat(".P.......P.", 2),
      "CP.......P.",
      ...repeat(".P.......P.", 2),
      ".PPPPPPPPP.",
      ".sssssssss.",
    ],
    [
      EMPTY_ROW,
      ".nnnnnnnnn.",
      ".PPPPPPPPP.",
      ".P.......P.",
      "CP.......P.",
      ".P.......P.",
      ".PPPPPPPPP.",
      ".sssssssss.",
      EMPTY_ROW,
    ],
    [
      EMPTY_ROW,
      EMPTY_ROW,
      ".nnnnnnnnn.",
      ".PPPPPPPPP.",
      "CP.......P.",
      ".PPPPPPPPP.",
      ".sssssssss.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    [...repeat(EMPTY_ROW, 3), ".nnnnnnnnn.", "CPPPPPPPPP.", ".sssssssss.", ...repeat(EMPTY_ROW, 3)],
    // ...the ridge, and the chimney past it
    [...repeat(EMPTY_ROW, 4), "CBBBBBBBBB.", ...repeat(EMPTY_ROW, 4)],
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
};
