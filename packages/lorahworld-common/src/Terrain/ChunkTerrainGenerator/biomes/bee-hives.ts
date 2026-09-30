// bee-hives.ts
//
// Wild bee hives: some tree kinds (`bee_hive_chance` on the kind — oaks,
// birches, cherries, the autumn maples and aspens, the odd acacia and
// jungle tree) carry a hive hanging
// beside the trunk under the canopy. Each hive is rolled from the tree's
// own seed (salted), so a chunk's hives are the same every time it is
// generated, and it is placed only after everything else in the chunk:
// in open air beside the trunk, or in place of one of the tree's own
// leaves on the underside of its canopy — never displacing anything else,
// so adding hives moved no tree, boulder, decoration or structure. A wild
// hive is found part-way full (its stage rolled too), so a lucky explorer
// finds honey waiting.

import type { BlockType } from "@/Blocks/BlockType";
import {
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { BEE_HIVE_GROWTH_STAGES } from "@/Blocks/farm-block-types";
import { createSeededRandom, type TSeededRandom } from "../seeded-random";
import { BEE_HIVE_SEED_OFFSET } from "./constants";
import { getTreeKindDefinition, treeCells, type ITreePlan, type TreePart } from "./tree-shapes";

/** A hive hangs at least this high above the tree's roots (above head height). */
export const BEE_HIVE_MIN_HEIGHT = 2 as const satisfies number;

const SIDES: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

interface IHiveCandidate {
  cell: BlockCellPosition;
  dy: number;
  /** Under the canopy: a leaf over it, or itself a leaf on the canopy's underside. */
  sheltered: boolean;
}

/**
 * The wild hive a planned tree carries, or null. Rolled against its kind's
 * `bee_hive_chance`, then hung beside the trunk (orthogonally next to a
 * log) at least BEE_HIVE_MIN_HEIGHT up, with open air beneath it: in a
 * cell of open air, or in place of one of the tree's own leaves. The
 * lowest cell under the canopy wins (a hive a player can reach from the
 * ground), then the lowest open one. `blockTypeAt` is what the chunk
 * already holds; the caller replaces the leaf a hive takes the place of.
 */
export function planTreeBeeHive(
  plan: ITreePlan,
  blockTypeAt: (x: number, y: number, z: number) => BlockType | undefined,
): WorldBlockDefinition | null {
  const kind = getTreeKindDefinition(plan.kind);
  const chance: number = kind.bee_hive_chance ?? 0;
  if (chance <= 0) {
    return null;
  }
  const random: TSeededRandom = createSeededRandom((plan.seed ^ BEE_HIVE_SEED_OFFSET) >>> 0);
  if (random() >= chance) {
    return null;
  }
  const cells = treeCells(plan);
  const drawn = new Map<string, TreePart>(
    cells.map(({ dx, dy, dz, part }) => [`${dx},${dy},${dz}`, part]),
  );
  const world = (dx: number, dy: number, dz: number): BlockType | undefined =>
    blockTypeAt(plan.trunk_x + dx, plan.base_y + dy, plan.trunk_z + dz);
  const candidates: IHiveCandidate[] = [];
  const considered = new Set<string>();
  // Search the sides from a rolled one, so hives do not all face one way
  const first_side: number = Math.floor(random() * SIDES.length);
  for (const { dx, dy, dz, part } of cells) {
    if (part !== "trunk" || dy < BEE_HIVE_MIN_HEIGHT) {
      continue;
    }
    for (let i = 0; i < SIDES.length; i++) {
      const [sx, sz] = SIDES[(first_side + i) % SIDES.length]!;
      const hx = dx + sx;
      const hz = dz + sz;
      const key = `${hx},${dy},${hz}`;
      if (considered.has(key)) {
        continue;
      }
      considered.add(key);
      // A hive hangs: open air beneath it, so it shows from below
      if (drawn.has(`${hx},${dy - 1},${hz}`) || world(hx, dy - 1, hz) !== undefined) {
        continue;
      }
      const own: TreePart | undefined = drawn.get(key);
      const occupant: BlockType | undefined = world(hx, dy, hz);
      const cell: BlockCellPosition = [plan.trunk_x + hx, plan.base_y + dy, plan.trunk_z + hz];
      if (own === undefined && occupant === undefined) {
        candidates.push({
          cell,
          dy,
          sheltered: drawn.get(`${hx},${dy + 1},${hz}`) === "canopy",
        });
      } else if (own === "canopy" && occupant === kind.canopy_block) {
        candidates.push({ cell, dy, sheltered: true });
      }
    }
  }
  const sheltered = candidates.filter((candidate) => candidate.sheltered);
  const pool = sheltered.length > 0 ? sheltered : candidates;
  if (pool.length === 0) {
    return null;
  }
  const lowest: number = Math.min(...pool.map((candidate) => candidate.dy));
  const chosen = pool.find((candidate) => candidate.dy === lowest)!;
  return createWorldBlock("BEE_HIVE", chosen.cell, {
    growth_stage: Math.floor(random() * BEE_HIVE_GROWTH_STAGES),
  });
}
