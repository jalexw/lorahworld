// brick-house-model.ts
//
// The brick house, layer by layer (see `../voxel-model.ts`): a tall
// townhouse of red clay brick, nine blocks by nine, with stone brick
// quoins at its corners and a stone brick string course between its two
// storeys, its gable to the street under a steep slate roof of stone
// stairs that slopes to the west and east from a brick ridge and overhangs
// it all round. The door is in the middle of the south front, up a stone
// step between flower pots and lanterns, a glazed window either side and
// three over it; every wall is glazed on both floors, the windows facing
// out. Downstairs, on pine boards, a campfire burns in a hearth in the
// north wall under the clay brick chimney that rises outside it past the
// ridge, a woven rug before it; an oak table with three chairs stands in
// the middle, a workbench in a corner and barrels by the door, and a
// flight of oak stairs two wide climbs the west wall northwards — barrels
// stored under its top — to the upper floor, open over the flight and
// railed off with fences, where two bookshelves, a rug, a lantern and a
// chest make a little study. The doorway and both floors are three blocks
// high, as a player stands. Columns run west to east (x - 5 .. x + 5: the
// walls are x - 4 .. x + 4, the eaves beyond), rows north to south
// (z - 5 .. z + 5: the chimney, the walls z - 4 .. z + 4, the step).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;
const CHIMNEY_ROW = ".....K....." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A layer of the roof: a course of stairs `inset` in from the eaves, brick gables, planked rafters. */
function roofLayer(inset: number): string[] {
  const pad: string = ".".repeat(inset);
  const inner: number = 9 - 2 * inset;
  return [
    `${pad}w${".".repeat((inner - 1) / 2)}K${".".repeat((inner - 1) / 2)}e${pad}`,
    `${pad}w${"K".repeat(inner)}e${pad}`,
    ...repeat(`${pad}wP${".".repeat(inner - 2)}Pe${pad}`, 7),
    `${pad}w${"K".repeat(inner)}e${pad}`,
    `${pad}w${".".repeat(inner)}e${pad}`,
  ];
}

/** A layer with only the chimney standing in it, outside the north wall. */
const CHIMNEY_LAYER: string[] = [CHIMNEY_ROW, ...repeat(EMPTY_ROW, 10)];

export const BRICK_HOUSE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "PINE_PLANKS" },
    K: { block_type: "CLAY_BRICKS" },
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    // The flight to the upper floor, climbed northwards
    u: { block_type: "OAK_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    F: { block_type: "CAMPFIRE" },
    "#": { block_type: "OAK_TABLE" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    R: { block_type: "BARREL" },
    b: { block_type: "WORKBENCH" },
    k: { block_type: "BOOKSHELF" },
    x: { block_type: "CHEST", facing: "west" },
    r: { block_type: "WOVEN_RUG" },
    l: { block_type: "LANTERN" },
    p: { block_type: "FLOWER_POT" },
  },
  layers: [
    // The ground floor: pine boards inside a cobblestone footing, the
    // chimney's foot, the step before the door between its pots and lanterns
    [CHIMNEY_ROW, ".CCCCCCCCC.", ...repeat(".CPPPPPPPC.", 7), ".CCCCCCCCC.", "...lpjpl..."],
    // The ground floor's walls: the hearth and its rug, the workbench, the
    // barrels under the stairs, the table and its chairs, the foot of the
    // flight, a lantern, a barrel by the door
    [
      CHIMNEY_ROW,
      ".BKKKFKKKB.",
      ".K..rrr.bK.",
      ".KRRrrr..K.",
      ".K....v..K.",
      ".K...>#<.K.",
      ".Kuu..^..K.",
      ".K.......K.",
      ".Kl.....RK.",
      ".BKKK.KKKB.",
      EMPTY_ROW,
    ],
    // ...the windows, and the next stair
    [
      CHIMNEY_ROW,
      ".BKNKKKNKB.",
      ".K.......K.",
      ".W.......E.",
      ".K.......K.",
      ".Kuu.....K.",
      ".K.......K.",
      ".W.......E.",
      ".K.......K.",
      ".BKSK.KSKB.",
      EMPTY_ROW,
    ],
    // ...the top course, beside the door, and the next stair
    [
      CHIMNEY_ROW,
      ".BKKKKKKKB.",
      ...repeat(".K.......K.", 2),
      ".Kuu.....K.",
      ...repeat(".K.......K.", 4),
      ".BKKK.KKKB.",
      EMPTY_ROW,
    ],
    // The upper floor on its stone brick string course, open over the
    // flight, the top stair in it
    [
      CHIMNEY_ROW,
      ".BBBBBBBBB.",
      ".BPPPPPPPB.",
      ".BuuPPPPPB.",
      ...repeat(".B..PPPPPB.", 4),
      ".BPPPPPPPB.",
      ".BBBBBBBBB.",
      EMPTY_ROW,
    ],
    // The upper storey: the fences round the stairwell, the bookshelves,
    // a rug, a lantern and a chest
    [
      CHIMNEY_ROW,
      ".BKKKKKKKB.",
      ".K.....kkK.",
      ".K.......K.",
      ".K..f....K.",
      ...repeat(".K..f.rr.K.", 2),
      ".K..f....K.",
      ".Kfff..lxK.",
      ".BKKKKKKKB.",
      EMPTY_ROW,
    ],
    // ...the windows, three over the door
    [
      CHIMNEY_ROW,
      ".BKNKKKNKB.",
      ".K.......K.",
      ".W.......E.",
      ...repeat(".K.......K.", 3),
      ".W.......E.",
      ".K.......K.",
      ".BKSKSKSKB.",
      EMPTY_ROW,
    ],
    // ...and the top course under the eaves
    [CHIMNEY_ROW, ".BKKKKKKKB.", ...repeat(".K.......K.", 7), ".BKKKKKKKB.", EMPTY_ROW],
    // The roof, a course of stairs in from the eaves each layer
    roofLayer(0),
    roofLayer(1),
    roofLayer(2),
    roofLayer(3),
    // ...the ridge, and the chimney past it
    ["....wKe....", ...repeat("....wBe....", 10)],
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
};
