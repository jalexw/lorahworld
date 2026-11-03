// log-cabin-model.ts
//
// The log cabin, layer by layer (see `../voxel-model.ts`): a woodcutter's
// one-room cabin of whole oak logs on a cobblestone footing, five blocks by
// seven, under a steep roof of stone stairs that overhangs it all round.
// The door is in the south gable, up a stone step between a rose and a
// tulip, with a window in every other wall; a woodpile is stacked against
// the east wall under the eaves. Inside, on a planked floor, a chest and a
// workbench stand against the north wall over a woven rug, and a lantern
// by the door lights the room. Columns run west to
// east (x - 1 .. x + 5 of the cabin's own walls), rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** The middle rows of a layer, between the gable walls. */
function sideRows(row: string): string[] {
  return Array.from({ length: 5 }, () => row);
}

export const LOG_CABIN_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    X: { block_type: "CHEST", facing: "south" },
    W: { block_type: "WORKBENCH" },
    r: { block_type: "WOVEN_RUG" },
    o: { block_type: "ROSE" },
    t: { block_type: "TULIP" },
    n: { block_type: "LANTERN" },
  },
  layers: [
    // The footing round a planked floor, the woodpile's bottom course, the
    // step before the door and its flowers
    [
      EMPTY_ROW,
      ".CCCCC.",
      ".CPPPC.",
      ".CPPPCL",
      ".CPPPCL",
      ".CPPPCL",
      ".CPPPC.",
      ".CCCCC.",
      "..ost..",
    ],
    // The log walls, the chest and the workbench, the rug, the lantern by
    // the doorway and the woodpile's top log
    [
      EMPTY_ROW,
      ".LLLLL.",
      ".LX.WL.",
      ".L...L.",
      ".L.r.LL",
      ".L...L.",
      ".Ln..L.",
      ".LL.LL.",
      EMPTY_ROW,
    ],
    // ...the windows
    [
      EMPTY_ROW,
      ".LL.LL.",
      ".L...L.",
      ".L...L.",
      EMPTY_ROW,
      ".L...L.",
      ".L...L.",
      ".LL.LL.",
      EMPTY_ROW,
    ],
    // ...and the top course, over the windows and beside the door — three
    // blocks high, as a player stands
    [EMPTY_ROW, ".LLLLL.", ...sideRows(".L...L."), ".LL.LL.", EMPTY_ROW],
    // The roof, a course of stairs in from the eaves each layer, the
    // gables boarded up between them
    ["w.....e", "wPPPPPe", ...sideRows("wP...Pe"), "wPPPPPe", "w.....e"],
    [".w...e.", ".wPPPe.", ...sideRows(".wP.Pe."), ".wPPPe.", ".w...e."],
    ["..w.e..", "..wPe..", ...sideRows("..w.e.."), "..wPe..", "..w.e.."],
    // ...and the ridge
    Array.from({ length: 9 }, () => "...B..."),
  ],
};
