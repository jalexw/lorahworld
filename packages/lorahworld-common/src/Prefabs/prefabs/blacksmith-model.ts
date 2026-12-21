// blacksmith-model.ts
//
// The smithy, layer by layer (see `../voxel-model.ts`): a tall cobblestone
// workshop, five blocks wide and eight deep, timber-framed above its oak
// beam, its gable to the street — and, down its east side, the forge: one
// long slope of the same slate roof carried on past the workshop's wall and
// down over a cobbled floor open to the street, on oak posts. At the back
// of the forge a campfire burns raised in a stone hearth under a hood of
// clay brick, whose chimney, two blocks thick, climbs out through the roof
// past the ridge; before it stand an anvil block of stone, a barrel to
// quench in and a workbench, with a low wall and a fence down the open
// side and, outside it, a cobblestone trough of still water. Three stone
// steps wide lead up to it from the street, and a doorway through to the
// workshop, whose own door is in the middle of its south front, up a step
// between two lanterns: weapon racks along the west wall, a suit of armour
// standing between barrels at the back, a chest and a workbench. Columns
// run west to east (the eaves x - 3, the workshop x - 2 .. x + 2, the forge
// to its posts at x + 6, the trough x + 7 .. x + 8), rows north to south
// (the walls z - 4 .. z + 3, the eaves and the steps beyond).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "............" as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/**
 * A layer of the roof: its `eave` rows overhanging north and south, the
 * `gable` at either end — the chimney in the north one and the row before
 * it — and the rafters between.
 */
function roofLayer(eave: string, gable: string, rafters: string, chimney_col: number = 7): string[] {
  const withChimney = (row: string): string => `${row.slice(0, chimney_col)}K${row.slice(chimney_col + 1)}`;
  return [eave, withChimney(gable), withChimney(rafters), ...repeat(rafters, 5), gable, eave];
}

/** A layer with only the chimney standing in it. */
const CHIMNEY_LAYER: string[] = roofLayer(EMPTY_ROW, EMPTY_ROW, EMPTY_ROW);

export const BLACKSMITH_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    B: { block_type: "STONE_BRICKS" },
    P: { block_type: "PINE_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    T: { block_type: "TIMBER_FRAME" },
    K: { block_type: "CLAY_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    F: { block_type: "CAMPFIRE" },
    o: { block_type: "STILL_WATER" },
    a: { block_type: "STONE_BATTLEMENT" },
    b: { block_type: "WORKBENCH" },
    R: { block_type: "BARREL" },
    A: { block_type: "SUIT_OF_ARMOR", facing: "south" },
    q: { block_type: "WEAPON_RACK", facing: "east" },
    x: { block_type: "CHEST", facing: "west" },
    f: { block_type: "OAK_FENCE" },
    l: { block_type: "LANTERN" },
  },
  layers: [
    // The floors: pine boards in the workshop, cobbles under the forge, the
    // trough outside, the workshop's step between its lanterns and the
    // forge's steps
    [
      EMPTY_ROW,
      ".CCCCCCCCC..",
      ...repeat(".CPPPCCCCC..", 2),
      ".CPPPCCCCCCC",
      ...repeat(".CPPPCCCCCoC", 2),
      ".CPPPCCCCCCC",
      ".CCCCCCCCC..",
      "..lsl.sss...",
    ],
    // The workshop's walls and what stands along them, the doorway through;
    // the hearth's stone bed, the anvil, the barrel and the workbench, the
    // low wall and the fence between the posts
    [
      EMPTY_ROW,
      ".BCCCBCCCL..",
      ".CRARCBBBC..",
      ".Cq..C...C..",
      ".Cq.xC.a.C..",
      ".C......RL..",
      ".Cb..C..bf..",
      ".C..lC...f..",
      ".BC.CB...L..",
      EMPTY_ROW,
    ],
    // ...the windows, and the fire between its stones
    [
      EMPTY_ROW,
      ".BCCCBCCCL..",
      ".C...CBFB...",
      ".C...C......",
      ".W...C......",
      ".C.......L..",
      ".W...C......",
      ".C...C......",
      ".BC.CB...L..",
      EMPTY_ROW,
    ],
    // ...the hood over it, and the low eave over the trough
    [
      "..........e.",
      ".BCCCBCCCLe.",
      ".C...CKKK.e.",
      ...repeat(".C...C....e.", 2),
      ".C.......Le.",
      ...repeat(".C...C....e.", 2),
      ".BC.CB...Le.",
      "..........e.",
    ],
    // The oak beam round the workshop and across the forge's front, the
    // hood drawing in
    [
      ".........e..",
      ".LLLLLLLLe..",
      ".L...LKKKe..",
      ...repeat(".L...L..Pe..", 5),
      ".LLLLLLLLe..",
      ".........e..",
    ],
    // The timber-framed storey over it, a window in each gable, open to
    // the rafters inside
    roofLayer("........e...", ".LTNTLTTe...", ".T...T.Pe...").map((row, i) =>
      i === 8 ? ".LTSTLTTe..." : row,
    ),
    roofLayer(".......e....", ".LLLLLTe....", ".L...LPe...."),
    // The roof over the workshop, a course of stairs in from the eaves
    // each layer, up to its stone ridge, the chimney rising beside it
    roofLayer("w.....e.....", "wTTTTTe.....", "wP...Pe....."),
    roofLayer(".w...e......", ".wTTTe......", ".wP.Pe......"),
    roofLayer("..wBe.......", "..wBe.......", "..wBe......."),
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
  // Over the middle of the workshop, in line with its door
  origin: [3, 5],
};
