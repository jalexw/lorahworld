// bird-nests.ts
//
// Wild birds' nests: some tree kinds (`bird_nest_chance` on the kind — the
// broadleaf and flowering trees, the pines, and the dead forest's bare
// trunks, where the crows build) carry a nest. Each nest is rolled from the
// tree's own seed (salted), so a chunk's nests are the same every time it
// is generated, and it is placed only after everything else in the chunk —
// the wild bee hives included — in a cell of open air sitting on its own
// tree: on a bough of its crown (one of its leaves), nestled against the
// crown where it can, or on top of a bare trunk, always with open sky
// above it. It never takes a cell anything else stands in, so adding nests
// moved no tree, boulder, decoration, structure or hive.

import type { BlockType } from "@/Blocks/BlockType";
import {
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { createSeededRandom, type TSeededRandom } from "../seeded-random";
import { BIRD_NEST_SEED_OFFSET } from "./constants";
import { getTreeKindDefinition, treeCells, type ITreePlan, type TreePart } from "./tree-shapes";

/** A nest sits at least this high above the tree's roots (on a bough, not in the grass). */
export const BIRD_NEST_MIN_HEIGHT = 2 as const satisfies number;

const SIDES: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

interface INestCandidate {
  cell: BlockCellPosition;
  dy: number;
  /** Beside one of its tree's own blocks: tucked against the crown or a stem. */
  nestled: boolean;
}

/**
 * The wild nest a planned tree carries, or null. Rolled against its kind's
 * `bird_nest_chance`, then set in a cell of open air at least
 * BIRD_NEST_MIN_HEIGHT up, resting on one of the tree's own blocks as the
 * chunk holds them (a leaf of its crown, or the top of its trunk) with open
 * air above it too. Nestled cells — beside another of the tree's blocks —
 * win over exposed ones, then the lowest (a nest a player can find), and
 * the rolled pick among those. `blockTypeAt` is what the chunk already
 * holds; the nest only ever goes where it holds nothing.
 */
export function planTreeBirdNest(
  plan: ITreePlan,
  blockTypeAt: (x: number, y: number, z: number) => BlockType | undefined,
): WorldBlockDefinition | null {
  const kind = getTreeKindDefinition(plan.kind);
  const chance: number = kind.bird_nest_chance ?? 0;
  if (chance <= 0) {
    return null;
  }
  const random: TSeededRandom = createSeededRandom((plan.seed ^ BIRD_NEST_SEED_OFFSET) >>> 0);
  if (random() >= chance) {
    return null;
  }
  const cells = treeCells(plan);
  const drawn = new Map<string, TreePart>(
    cells.map(({ dx, dy, dz, part }) => [`${dx},${dy},${dz}`, part]),
  );
  const world = (dx: number, dy: number, dz: number): BlockType | undefined =>
    blockTypeAt(plan.trunk_x + dx, plan.base_y + dy, plan.trunk_z + dz);
  // The tree's own block, as the chunk holds it (not displaced by a hive,
  // another tree's wood or a hillside)
  const ownBlockAt = (dx: number, dy: number, dz: number): boolean => {
    const part: TreePart | undefined = drawn.get(`${dx},${dy},${dz}`);
    if (part === undefined) {
      return false;
    }
    return world(dx, dy, dz) === (part === "trunk" ? kind.trunk_block : kind.canopy_block);
  };
  const isOpen = (dx: number, dy: number, dz: number): boolean =>
    !drawn.has(`${dx},${dy},${dz}`) && world(dx, dy, dz) === undefined;
  const candidates: INestCandidate[] = [];
  const considered = new Set<string>();
  for (const { dx, dy, dz } of cells) {
    const ny: number = dy + 1;
    const key = `${dx},${ny},${dz}`;
    if (ny < BIRD_NEST_MIN_HEIGHT || considered.has(key)) {
      continue;
    }
    considered.add(key);
    // Resting on its own tree, in open air, under open sky
    if (!ownBlockAt(dx, dy, dz) || !isOpen(dx, ny, dz) || !isOpen(dx, ny + 1, dz)) {
      continue;
    }
    candidates.push({
      cell: [plan.trunk_x + dx, plan.base_y + ny, plan.trunk_z + dz],
      dy: ny,
      nestled: SIDES.some(([sx, sz]) => ownBlockAt(dx + sx, ny, dz + sz)),
    });
  }
  const nestled = candidates.filter((candidate) => candidate.nestled);
  const pool = nestled.length > 0 ? nestled : candidates;
  if (pool.length === 0) {
    return null;
  }
  const lowest: number = Math.min(...pool.map((candidate) => candidate.dy));
  const choices = pool.filter((candidate) => candidate.dy === lowest);
  const chosen = choices[Math.floor(random() * choices.length)]!;
  return createWorldBlock("BIRD_NEST", chosen.cell);
}
