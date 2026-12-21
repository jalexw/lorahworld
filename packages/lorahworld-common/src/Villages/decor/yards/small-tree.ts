// small-tree.ts
//
// The small tree of a back yard: a trunk with a round crown over it, all of
// it resting on the ground its trunk stands on, its leaves high enough to
// walk under. Pure.

import type { BlockType } from "@/Blocks/BlockType";
import { VILLAGE_OVERHEAD_CLEARANCE } from "../decor-context";
import type { IVillageDecorBlock } from "../VillageDecor";

const TRUNK_HEIGHT: number = VILLAGE_OVERHEAD_CLEARANCE + 1;
/** The crown, as (x, z, height over its lowest leaves); the trunk fills the middle of the first course. */
const CROWN: readonly (readonly [x: number, z: number, up: number])[] = [
  [-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0],
  [-1, -1, 0], [1, 1, 0],
  [0, 0, 1], [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
  [0, 0, 2],
];

export function smallTree(x: number, z: number, wood: { log: BlockType; leaves: BlockType }): IVillageDecorBlock[] {
  const rest = { rest_x: x, rest_z: z };
  return [
    ...Array.from({ length: TRUNK_HEIGHT }, (_, dy) => ({ block_type: wood.log, x, z, dy, ...rest })),
    ...CROWN.map(([dx, dz, up]) => ({
      block_type: wood.leaves,
      x: x + dx,
      z: z + dz,
      dy: VILLAGE_OVERHEAD_CLEARANCE + up,
      ...rest,
    })),
  ];
}
