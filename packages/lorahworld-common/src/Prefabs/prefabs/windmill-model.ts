// windmill-model.ts
//
// The windmill, layer by layer (see `../voxel-model.ts`): a square tower
// five blocks a side — cobblestone to the lintel of its door, whitewashed
// plaster above between bands of timber framing, glazed at the sides and
// the back — under a thatched cap, and on its front the sails: a log axle
// out of the wall to a log hub two blocks before it, and four log stocks
// reaching four blocks up, down and to either side of the hub, each with
// its sail of timber-framed cloth along it, turned the same way round like
// a pinwheel, a block clear of the wall. (Stocks of oak fence read as a
// ladder: a fence's rails run into the solid cloth beside it.)
// The hub stands nine blocks up, so the lowest sail clears the head of
// anyone on the step before the door beneath it. Inside, on oak boards,
// barrels and a chest of flour against the back, a hay bale, a workbench
// and a lantern. Its front (the sails and the door) faces south. Columns
// run west to east (the sails' span, x - 4 .. x + 4; the tower x - 2 ..
// x + 2), rows north to south (the tower z - 2 .. z + 2, the step and the
// axle z + 3, the sails z + 4).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "........." as const;

/**
 * One storey of the tower: its wall in `wall` round what stands `inside`
 * (three rows of three — or a whole row of five, to glaze the sides), the
 * front's middle `door`, and the sails' plane before it.
 */
function storey(wall: string, inside: [string, string, string], door: string, sails: string = EMPTY_ROW): string[] {
  const row = (cells: string): string => `..${cells.length === 5 ? cells : `${wall}${cells}${wall}`}..`;
  return [
    `..${wall.repeat(5)}..`,
    row(inside[0]),
    row(inside[1]),
    row(inside[2]),
    `..${wall}${wall}${door}${wall}${wall}..`,
    EMPTY_ROW,
    sails,
  ];
}

export const WINDMILL_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    X: { block_type: "PLASTER" },
    T: { block_type: "TIMBER_FRAME" },
    L: { block_type: "WOOD_LOG" },
    H: { block_type: "THATCH" },
    n: { block_type: "THATCH_STAIRS", facing: "north" },
    s: { block_type: "THATCH_STAIRS", facing: "south" },
    w: { block_type: "THATCH_STAIRS", facing: "west" },
    e: { block_type: "THATCH_STAIRS", facing: "east" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    R: { block_type: "BARREL" },
    k: { block_type: "CHEST", facing: "south" },
    h: { block_type: "HAY_BALE" },
    b: { block_type: "WORKBENCH" },
    l: { block_type: "LANTERN" },
  },
  layers: [
    // The floor: oak boards inside a cobblestone footing, the step before the door
    ["..CCCCC..", "..CPPPC..", "..CPPPC..", "..CPPPC..", "..CCCCC..", "....j....", EMPTY_ROW],
    // The cobblestone storey: the door, the stores against the back, the
    // windows at the sides
    storey("C", ["RkR", "h.b", "l.h"], "."),
    storey("C", ["...", "W...E", "..."], "."),
    storey("C", ["...", "...", "..."], "."),
    // The lintel, timber-framed, and the plastered storeys above, the
    // lowest sail and its cloth hanging before the front
    storey("T", ["...", "...", "..."], "T"),
    storey("X", ["...", "...", "..."], "X", "...TL...."),
    // ...glazed at the back and the sides
    storey("X", ["...", "W...X", "..."], "X", "...TL....").map((row, i) => (i === 0 ? "..XXNXX.." : row)),
    storey("X", ["...", "X...E", "..."], "X", "...TL...."),
    // ...the eastern sail's cloth below its arm
    storey("X", ["...", "...", "..."], "X", "....L.TTT"),
    // The axle out of the wall to the hub, and the arms reaching either side of it
    storey("T", ["...", "...", "..."], "T", "LLLLLLLLL").map((row, i) => (i === 5 ? "....L...." : row)),
    // ...the western sail's cloth above its arm, the upper arm rising
    storey("T", ["...", "...", "..."], "T", "TTT.L...."),
    // The thatched cap, a course of thatch stairs in from its eaves each
    // layer, the upper sail's cloth beside its arm
    ["..HnnnH..", "..wHHHe..", "..wHHHe..", "..wHHHe..", "..HsssH..", EMPTY_ROW, "....LT..."],
    [EMPTY_ROW, "...HnH...", "...wHe...", "...HsH...", EMPTY_ROW, EMPTY_ROW, "....LT..."],
    [EMPTY_ROW, EMPTY_ROW, "....H....", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, "....LT..."],
  ],
  // Over the middle of the tower, not of the sails before it
  origin: [4, 2],
};
