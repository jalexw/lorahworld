// cottage-model.ts
//
// The cottage, layer by layer (see `../voxel-model.ts`): a timber-framed
// house of oak planks on a cobblestone floor, seven blocks by nine, under a
// gabled roof of slate-grey stone stairs that overhangs it all round. Oak
// logs stand at its corners and halfway along its long walls and run round
// under the eaves; the door is in the south wall, up a stone step, with a
// window either side, a rose and a tulip by the step and two windows in
// each long wall. Inside, under the open rafters, a campfire burns in a
// cobblestone hearth against the north wall, its chimney rising past the
// ridge, with a chest to one side, a workbench to the other and a red rug
// on the floor between. Columns run west to east (x - 1 .. x + 7 of the
// house's own walls), rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "........." as const;

/** The middle rows of a roof layer, between its gables. */
function roofRows(row: string): string[] {
  return Array.from({ length: 7 }, () => row);
}

export const COTTAGE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    F: { block_type: "CAMPFIRE" },
    X: { block_type: "CHEST", facing: "south" },
    W: { block_type: "WORKBENCH" },
    r: { block_type: "ROYAL_CARPET" },
    o: { block_type: "ROSE" },
    t: { block_type: "TULIP" },
  },
  layers: [
    // The floor: a cobblestone border round the planks, the chimney's
    // foot behind the hearth, the step before the door and its flowers
    [
      "....C....",
      ".CCCCCCC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CPPPPPC.",
      ".CCCCCCC.",
      "..o.s.t..",
    ],
    // The walls: the hearth, the chest and the workbench, the rug, the door
    [
      "....C....",
      ".LPCFCPL.",
      ".PX...WP.",
      ".P.....P.",
      ".P.....P.",
      ".L.rrr.L.",
      ".P.rrr.P.",
      ".P.....P.",
      ".P.....P.",
      ".LPP.PPL.",
      EMPTY_ROW,
    ],
    // ...the windows
    [
      "....C....",
      ".LPPCPPL.",
      ".P.....P.",
      ".........",
      ".P.....P.",
      ".L.....L.",
      ".P.....P.",
      ".........",
      ".P.....P.",
      ".L.P.P.L.",
      EMPTY_ROW,
    ],
    // ...and the beam round under the eaves, over the windows and beside
    // the door — three blocks high, as a player stands
    [
      "....C....",
      ".LLLCLLL.",
      ".L.....L.",
      ".L.....L.",
      ".L.....L.",
      ".L.....L.",
      ".L.....L.",
      ".L.....L.",
      ".L.....L.",
      ".LLL.LLL.",
      EMPTY_ROW,
    ],
    // The roof, a course of stairs in from the eaves each layer, the
    // gables boarded up between them and the rafters planked under them
    ["w...C...e", "wPPPPPPPe", ...roofRows("wP.....Pe"), "wPPPPPPPe", "w.......e"],
    [".w..C..e.", ".wPPPPPe.", ...roofRows(".wP...Pe."), ".wPPPPPe.", ".w.....e."],
    ["..w.C.e..", "..wPPPe..", ...roofRows("..wP.Pe.."), "..wPPPe..", "..w...e.."],
    // ...the ridge, and the chimney through it
    ["...wCe...", ...Array.from({ length: 10 }, () => "...wBe...")],
    ["....C....", ...Array.from({ length: 10 }, () => EMPTY_ROW)],
    ["....C....", ...Array.from({ length: 10 }, () => EMPTY_ROW)],
  ],
};
