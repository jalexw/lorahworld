// storehouse-model.ts
//
// The storehouse, layer by layer (see `../voxel-model.ts`): a tall, plain
// granary eight blocks by nine, two courses of cobblestone footings under
// walls of pine boards between oak posts, its gable to the street under a
// steep roof of oak stairs that overhangs it all round. Its great doorway
// stands open in the south front, two blocks wide and three high, up a
// ramp of stone steps between two lanterns; straight over it the loft's
// loading door opens as wide, and over that a log hoist beam juts out two
// blocks past the wall, a bale of hay hanging from it on its rope (a line
// of fence posts). Inside, on pine boards, barrels stand stacked three high
// and hay bales piled along the east wall, chests at the back, and a flight
// of oak stairs climbs the west wall northwards to the loft, railed off
// along the stairwell, where there are more barrels, hay and a chest under
// the rafters. Four blocks clear below, as a player stands and more.
// Columns run west to east (the walls x - 3 .. x + 4, the doorway x and
// x + 1, the eaves beyond), rows north to south (the walls z - 4 .. z + 4,
// the ramp under the eaves z + 5, the hoisted bale z + 6).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = ".........." as const;
const ROPE_ROW = "....f....." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A course of the roof: its `eave` over the yard and the street, the back gable, the rafters, the front gable. */
function roofLayer(eave: string, gable: string, rafters: string, front: string = gable, hoist: string = EMPTY_ROW): string[] {
  return [eave, gable, ...repeat(rafters, 7), front, eave, hoist];
}

export const STOREHOUSE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "PINE_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    w: { block_type: "OAK_STAIRS", facing: "west" },
    e: { block_type: "OAK_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    // The flight to the loft, climbed northwards
    u: { block_type: "OAK_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    R: { block_type: "BARREL" },
    y: { block_type: "HAY_BALE" },
    x: { block_type: "CHEST", facing: "south" },
    X: { block_type: "CHEST", facing: "west" },
    l: { block_type: "LANTERN" },
  },
  layers: [
    // The floor in its footing, and the ramp up to the doorway between its lanterns
    [EMPTY_ROW, ".CCCCCCCC.", ...repeat(".CPPPPPPC.", 7), ".CCCCCCCC.", "...lssl...", EMPTY_ROW],
    // The footings: the stores along the back and the east wall, the foot
    // of the flight, the doorway
    [
      EMPTY_ROW,
      ".CCCCCCCC.",
      ".CRRxxyyC.",
      ".CR....yC.",
      ".C.....RC.",
      ".L.....RL.",
      ".C.....RC.",
      ".Cu....yC.",
      ".C....yyC.",
      ".CCC..CCC.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    [
      EMPTY_ROW,
      ".CCCCCCCC.",
      ".CR...yyC.",
      ".C.....yC.",
      ".C.....RC.",
      ".L.....RL.",
      ".Cu.....C.",
      ".C......C.",
      ".C.....yC.",
      ".CCC..CCC.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // The pine boards over them, a window either side by the door
    [
      EMPTY_ROW,
      ".LPPPPPPL.",
      ...repeat(".P......P.", 2),
      ".P.....RP.",
      ".Lu.....L.",
      ".P......P.",
      ".W......E.",
      ".P......P.",
      ".LPP..PPL.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // ...the oak lintel over the doorway
    [
      EMPTY_ROW,
      ".LPPPPPPL.",
      ...repeat(".P......P.", 2),
      ".Pu.....P.",
      ".L......L.",
      ...repeat(".P......P.", 3),
      ".LPLLLLPL.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // The loft's floor on its oak beam, open over the flight, the top stair in it
    [
      EMPTY_ROW,
      ".LLLLLLLL.",
      ".LPPPPPPL.",
      ".LuPPPPPL.",
      ...repeat(".L.PPPPPL.", 5),
      ".LLLLLLLL.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // The loft: its stores, the fences along the stairwell, the loading
    // door, and the bale hanging before it
    [
      EMPTY_ROW,
      ".LPPPPPPL.",
      ".P..yyRRP.",
      ".P....yRP.",
      ".P.f...XP.",
      ".L.f....L.",
      ...repeat(".P.f....P.", 3),
      ".LPP..PPL.",
      EMPTY_ROW,
      "....y.....",
    ],
    // ...its windows, and the rope
    [
      EMPTY_ROW,
      ".LPNPPNPL.",
      ".P..y..RP.",
      ".P......P.",
      ".W......E.",
      ".L......L.",
      ".W......E.",
      ...repeat(".P......P.", 2),
      ".LPP..PPL.",
      EMPTY_ROW,
      ROPE_ROW,
    ],
    // The roof, a course of oak stairs in from the eaves each layer, the
    // top of the loading door in its front gable, then its lintel
    roofLayer("w........e", "wPPPPPPPPe", "wP......Pe", "wPPP..PPPe", ROPE_ROW),
    roofLayer(".w......e.", ".wPPPPPPe.", ".wP....Pe.", ".wPLLLLPe.", ROPE_ROW),
    // ...the hoist beam out of the gable
    roofLayer("..w....e..", "..wPPPPe..", "..wP..Pe..", "..wPLPPe..", "....L.....").map((row, i) =>
      i === 10 ? "..w.L..e.." : row,
    ),
    roofLayer("...w..e...", "...wPPe...", "...w..e..."),
    // ...and the ridge, where the two slopes meet
    [...repeat("....we....", 11), EMPTY_ROW],
  ],
  // Over the middle of the floor, the doorway's west half
  origin: [4, 5],
};
