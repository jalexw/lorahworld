// clutter-kits.ts
//
// What stands about by each kind of building, as data: the pieces (a few
// blocks set together against a wall) and, for each prefab, which of them
// it may have, on which sides, how likely. Adding clutter is an entry here.

import type { BlockType } from "@/Blocks/BlockType";
import type { PrefabId } from "@/Prefabs/PrefabType";

export type TClutterSide = "front" | "sides" | "back";

export interface IClutterBlock {
  readonly block_type: BlockType;
  /** Cells along the wall from the piece's first. */
  readonly at: number;
  readonly dy?: number;
  /** Which way an orientable block faces: away from the wall, or along it either way. */
  readonly faces?: "out" | "next" | "previous";
}

export interface IClutterPiece {
  readonly blocks: readonly IClutterBlock[];
}

export const CLUTTER_PIECES = {
  woodpile: {
    blocks: [
      { block_type: "WOODPILE", at: 0, faces: "out" },
      { block_type: "WOODPILE", at: 1, faces: "out" },
      { block_type: "WOODPILE", at: 0, dy: 1, faces: "out" },
    ],
  },
  low_woodpile: {
    blocks: [
      { block_type: "WOODPILE", at: 0, faces: "out" },
      { block_type: "WOODPILE", at: 1, faces: "out" },
    ],
  },
  // A log stood on end, beside what it split
  chopping_block: {
    blocks: [
      { block_type: "WOODPILE", at: 0, faces: "out" },
      { block_type: "WOOD_LOG", at: 2 },
    ],
  },
  barrel: { blocks: [{ block_type: "BARREL", at: 0 }] },
  barrels: { blocks: [{ block_type: "BARREL", at: 0 }, { block_type: "BARREL", at: 1 }] },
  barrel_and_crate: { blocks: [{ block_type: "CRATE", at: 0 }, { block_type: "BARREL", at: 1 }] },
  crate_stack: {
    blocks: [
      { block_type: "CRATE", at: 0 },
      { block_type: "CRATE", at: 0, dy: 1 },
      { block_type: "CRATE", at: 1 },
    ],
  },
  hay_bale: { blocks: [{ block_type: "HAY_BALE", at: 0 }] },
  hay_stack: {
    blocks: [
      { block_type: "HAY_BALE", at: 0 },
      { block_type: "HAY_BALE", at: 1 },
      { block_type: "HAY_BALE", at: 1, dy: 1 },
    ],
  },
  hay_and_barrel: { blocks: [{ block_type: "HAY_BALE", at: 0 }, { block_type: "BARREL", at: 1 }] },
  table_and_chairs: {
    blocks: [
      { block_type: "OAK_CHAIR", at: 0, faces: "next" },
      { block_type: "OAK_TABLE", at: 1 },
      { block_type: "OAK_CHAIR", at: 2, faces: "previous" },
    ],
  },
} as const satisfies Record<string, IClutterPiece>;

export type TClutterPieceId = keyof typeof CLUTTER_PIECES;

/** One thing a building may have: one of `pieces`, on one of `sides`, `chance` of the time. */
export interface IClutterKit {
  readonly pieces: readonly TClutterPieceId[];
  readonly sides: readonly TClutterSide[];
  readonly chance: number;
}

/** What a home may have by it, whatever it is built of. */
const HOME_KITS: readonly IClutterKit[] = [
  { pieces: ["low_woodpile", "woodpile"], sides: ["sides", "back"], chance: 0.3 },
  { pieces: ["barrel"], sides: ["sides", "back"], chance: 0.3 },
];

export const CLUTTER_KITS: Readonly<Partial<Record<PrefabId, readonly IClutterKit[]>>> = {
  cottage: HOME_KITS,
  thatched_cottage: HOME_KITS,
  stone_house: HOME_KITS,
  brick_house: HOME_KITS,
  townhouse: [{ pieces: ["barrel", "low_woodpile"], sides: ["back"], chance: 0.3 }],
  log_cabin: [
    { pieces: ["woodpile"], sides: ["sides", "back"], chance: 0.9 },
    { pieces: ["chopping_block"], sides: ["sides", "back"], chance: 0.7 },
  ],
  tavern: [
    { pieces: ["table_and_chairs"], sides: ["front", "sides"], chance: 0.8 },
    { pieces: ["table_and_chairs"], sides: ["front"], chance: 0.4 },
    { pieces: ["barrels", "barrel_and_crate"], sides: ["sides", "back"], chance: 1 },
    { pieces: ["crate_stack"], sides: ["back"], chance: 0.6 },
  ],
  bakery: [
    { pieces: ["table_and_chairs"], sides: ["front"], chance: 0.6 },
    { pieces: ["low_woodpile"], sides: ["sides", "back"], chance: 0.8 },
    { pieces: ["barrel_and_crate", "crate_stack"], sides: ["sides", "back"], chance: 0.6 },
  ],
  storehouse: [
    { pieces: ["crate_stack"], sides: ["front", "sides"], chance: 0.9 },
    { pieces: ["barrels", "barrel_and_crate"], sides: ["sides", "back"], chance: 0.8 },
  ],
  blacksmith: [
    { pieces: ["barrel_and_crate"], sides: ["sides", "back"], chance: 0.8 },
    { pieces: ["woodpile", "low_woodpile"], sides: ["sides", "back"], chance: 0.6 },
  ],
  barn: [
    { pieces: ["hay_stack", "hay_and_barrel"], sides: ["front", "sides"], chance: 0.9 },
    { pieces: ["hay_stack", "hay_bale"], sides: ["sides", "back"], chance: 0.6 },
    { pieces: ["barrel_and_crate"], sides: ["sides", "back"], chance: 0.5 },
  ],
  stable: [
    { pieces: ["hay_stack", "hay_and_barrel"], sides: ["sides", "back"], chance: 0.9 },
    { pieces: ["hay_bale"], sides: ["front", "sides"], chance: 0.6 },
  ],
  windmill: [
    { pieces: ["hay_and_barrel", "barrel_and_crate"], sides: ["front", "sides"], chance: 0.8 },
    { pieces: ["crate_stack"], sides: ["sides", "back"], chance: 0.5 },
  ],
  watchtower: [{ pieces: ["barrel", "crate_stack"], sides: ["sides", "back"], chance: 0.6 }],
  // Beside a farm plot's gate, waiting for the cart
  wheat_field: [{ pieces: ["hay_bale", "hay_stack"], sides: ["front"], chance: 0.7 }],
  animal_pen: [{ pieces: ["hay_bale", "hay_and_barrel"], sides: ["front"], chance: 0.6 }],
  orchard: [{ pieces: ["crate_stack", "barrel_and_crate"], sides: ["front"], chance: 0.6 }],
};
