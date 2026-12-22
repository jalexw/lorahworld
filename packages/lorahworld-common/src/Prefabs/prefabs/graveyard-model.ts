// graveyard-model.ts
//
// The graveyard, layer by layer (see `../voxel-model.ts`): a small
// churchyard eleven blocks square inside a low wall of cobblestone and
// mossy stone brick, entered between two gateposts in the middle of its
// south side, each carrying a lantern. Rows of headstones stand either
// side of the path — carved, mossy and cracked, and low ones worn to a
// ledge —, a rose, a lily or a candle before some and the earth still bare
// before another; at the head of the path a tall stone cross rises with
// ivy on it, and in the north-east corner a dark pine leans over the wall.
// Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer, type TModelCell } from "./model-layers";

const COLS = 11 as const;
const ROWS = 11 as const;

/** The pine's trunk, the cross's upright and the gateposts, as [column, row]. */
const PINE: readonly TModelCell[] = [[8, 2]];
const CROSS: readonly TModelCell[] = [[5, 2]];
const GATEPOSTS: readonly TModelCell[] = [[4, 10], [6, 10]];

export const GRAVEYARD_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    M: { block_type: "MOSSY_STONE_BRICKS" },
    B: { block_type: "STONE_BRICKS" },
    1: { block_type: "CHISELED_STONE_BRICKS" },
    2: { block_type: "MOSSY_STONE_BRICKS" },
    3: { block_type: "CRACKED_STONE_BRICKS" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    "~": { block_type: "TILLED_SOIL" },
    c: { block_type: "CANDLES" },
    r: { block_type: "ROSE" },
    i: { block_type: "LILY" },
    n: { block_type: "NIGHTSHADE" },
    v: { block_type: "IVY", facing: "south" },
    g: { block_type: "TALL_GRASS" },
    l: { block_type: "LANTERN" },
    L: { block_type: "PINE_LOG" },
    a: { block_type: "PINE_LEAVES" },
  },
  layers: [
    // The wall and its gate, the headstones, the cross's foot, the pine
    [
      "MCMCCMCCMCM",
      "Cv.g.....gM",
      "M1.3.B..L.C",
      "Cr.....g..M",
      "M.........C",
      "C2.s...1.3M",
      "Mi.c...~..C",
      "C.......g.C",
      "M3.1...s.2M",
      "Cg.r...n.cM",
      "CMCMB.BCMCC",
    ],
    // The gateposts, the cross rising
    stampedLayer(COLS, ROWS, [
      { char: "1", cells: CROSS },
      { char: "B", cells: GATEPOSTS },
      { char: "L", cells: PINE },
    ]),
    // Its arms, the lanterns on the gateposts, the pine's lowest boughs
    stampedLayer(COLS, ROWS, [
      { char: "a", trunks: PINE, half_widths: [2, 1, 0], core: "L" },
      { char: "1", cells: [[4, 2], [5, 2], [6, 2]] },
      { char: "l", cells: GATEPOSTS },
    ]),
    // The head of the cross, the pine narrowing to its tip
    stampedLayer(COLS, ROWS, [
      { char: "a", trunks: PINE, half_widths: [1, 1], core: "L" },
      { char: "1", cells: CROSS },
    ]),
    stampedLayer(COLS, ROWS, [{ char: "a", trunks: PINE, half_widths: [1, 1], core: "L" }]),
    stampedLayer(COLS, ROWS, [{ char: "a", trunks: PINE, half_widths: [1, 0], core: "L" }]),
    stampedLayer(COLS, ROWS, [{ char: "a", trunks: PINE, half_widths: [0] }]),
  ],
};
