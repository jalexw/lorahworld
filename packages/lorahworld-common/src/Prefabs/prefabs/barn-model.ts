// barn-model.ts
//
// The barn, layer by layer (see `../voxel-model.ts`): a tall timber barn
// of oak planks on a log frame, nine blocks by eleven, on a cobblestone
// footing under a steep roof of stone stairs that overhangs it all round.
// Its great doors stand open in the south gable, three blocks wide and
// three high, up a ramp of stone steps, with a loft door over them and a
// small door at the back. Inside, past a chest and a workbench at the north
// end, fences partition four stalls along the side walls, strewn with
// grass for straw. Columns run west to east (x - 5 .. x + 5 with the
// eaves), rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** One course of the roof, `inset` in from the eaves: its stairs, its gables boarded between them. */
function roofCourse(inset: number, gable: string, inner: string): string[] {
  const pad: string = ".".repeat(inset);
  const eave = `${pad}w${".".repeat(9 - inset * 2)}e${pad}`;
  const end = `${pad}w${gable}e${pad}`;
  const middle = `${pad}w${inner}e${pad}`;
  return [eave, end, ...repeat(middle, 9), end, eave];
}

export const BARN_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    X: { block_type: "CHEST", facing: "south" },
    W: { block_type: "WORKBENCH" },
    g: { block_type: "TALL_GRASS" },
  },
  layers: [
    // The floor in its footing, and the ramp up to the great doors
    [EMPTY_ROW, ".CCCCCCCCC.", ...repeat(".CPPPPPPPC.", 9), ".CCCCCCCCC.", "....sss...."],
    // The walls on their posts, the back door, the chest and the workbench,
    // the stalls and their straw, the great doors
    [
      EMPTY_ROW,
      ".LPPP.PPPL.",
      ".PX.....WP.",
      ...repeat(".P.......P.", 2),
      ".Lff...ffL.",
      ".Pg.....gP.",
      ".P.g...g.P.",
      ".Lff...ffL.",
      ".P.g...g.P.",
      ".Pg.....gP.",
      ".LPP...PPL.",
      EMPTY_ROW,
    ],
    [
      EMPTY_ROW,
      ".LPPP.PPPL.",
      ...repeat(".P.......P.", 3),
      ".L.......L.",
      ...repeat(".P.......P.", 2),
      ".L.......L.",
      ...repeat(".P.......P.", 2),
      ".LPP...PPL.",
      EMPTY_ROW,
    ],
    // ...the windows along the sides, the top of the back door
    [
      EMPTY_ROW,
      ".LPPP.PPPL.",
      ".P.......P.",
      EMPTY_ROW,
      ".P.......P.",
      ".L.......L.",
      EMPTY_ROW,
      ".P.......P.",
      ".L.......L.",
      EMPTY_ROW,
      ".P.......P.",
      ".LPP...PPL.",
      EMPTY_ROW,
    ],
    // ...and the beam round under the eaves, over the great doors
    [EMPTY_ROW, ".LLLLLLLLL.", ...repeat(".L.......L.", 9), ".LLLLLLLLL.", EMPTY_ROW],
    // The roof, a course of stairs in from the eaves each layer, the
    // gables boarded up between them (the loft door in the south one) and
    // the rafters planked under them
    roofCourse(0, "PPPPPPPPP", "P.......P"),
    roofCourse(1, "PPPPPPP", "P.....P"),
    (() => {
      const course = roofCourse(2, "PPPPP", "P...P");
      // The loft door over the great doors
      course[11] = "..wPP.PPe..";
      return course;
    })(),
    roofCourse(3, "PPP", "P.P"),
    roofCourse(4, "P", "."),
    // ...and the ridge
    repeat(".....B.....", 13),
  ],
};
