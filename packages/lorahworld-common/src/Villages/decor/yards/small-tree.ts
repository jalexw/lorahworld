// small-tree.ts
//
// The small tree of a back yard: a trunk with a crown over it — round, or a
// conifer's spire, or an acacia's flat top — all of it resting on the ground
// its trunk stands on, its leaves high enough to walk under. Pure.

import type { BlockType } from "@/Blocks/BlockType";
import { VILLAGE_OVERHEAD_CLEARANCE } from "../decor-context";
import type { IVillageDecorBlock } from "../VillageDecor";

/** A cell of a crown, by its height over the lowest leaves. */
type TCrownCell = readonly [x: number, z: number, up: number];

const TRUNK_HEIGHT: number = VILLAGE_OVERHEAD_CLEARANCE + 1;
const beside = (up: number): readonly TCrownCell[] => [[-1, 0, up], [1, 0, up], [0, -1, up], [0, 1, up]];
const corners = (up: number): readonly TCrownCell[] => [[-1, -1, up], [1, 1, up], [-1, 1, up], [1, -1, up]];

/** The crowns, none wider than a cell either way; the trunk fills the middle of the first course. */
const CROWNS = {
  round: [...beside(0), [-1, -1, 0], [1, 1, 0], [0, 0, 1], ...beside(1), [0, 0, 2]],
  spire: [...beside(0), ...corners(0), [0, 0, 1], ...beside(1), [0, 0, 2], [0, 0, 3]],
  flat: [[0, 0, 1], ...beside(1), ...corners(1)],
} as const satisfies Record<string, readonly TCrownCell[]>;

export interface IVillageYardTree {
  readonly log: BlockType;
  readonly leaves: BlockType;
  /** Round when omitted. */
  readonly crown?: keyof typeof CROWNS;
}

export function smallTree(x: number, z: number, { log, leaves, crown = "round" }: IVillageYardTree): IVillageDecorBlock[] {
  const rest = { rest_x: x, rest_z: z };
  return [
    ...Array.from({ length: TRUNK_HEIGHT }, (_, dy) => ({ block_type: log, x, z, dy, ...rest })),
    ...CROWNS[crown].map(([dx, dz, up]) => ({
      block_type: leaves,
      x: x + dx,
      z: z + dz,
      dy: VILLAGE_OVERHEAD_CLEARANCE + up,
      ...rest,
    })),
  ];
}
