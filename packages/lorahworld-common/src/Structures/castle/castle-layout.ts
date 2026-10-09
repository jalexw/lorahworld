// castle-layout.ts
//
// Rolling an abandoned castle's plan and walls from its site's seed, with
// the Demon King's castle's own planner and wall builder: the same seed
// always rolls the same castle. Rolls are cached (a castle is looked at by
// every chunk it covers, and by the planner deciding where castles stand).

import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { planCastle, type ICastlePlan } from "@/Dungeons/castle/castle-plan";
import { createCastleGrid, type ICastleGrid } from "@/Dungeons/castle/castle-geometry";
import { buildCastleWalls } from "@/Dungeons/castle/castle-walls";
import type { IAbandonedCastleSpec } from "./AbandonedCastleSpec";

/** Salts a site's seed for its layout, apart from its ruin and its loot. */
const ABANDONED_CASTLE_LAYOUT_SALT = 0xab0c_a57e as const satisfies number;
/** How many rolled layouts are kept. */
const LAYOUT_CACHE_SIZE = 64 as const satisfies number;

export interface IAbandonedCastleLayout {
  readonly plan: ICastlePlan;
  readonly grid: ICastleGrid;
}

const cache = new WeakMap<IAbandonedCastleSpec, Map<number, IAbandonedCastleLayout>>();

/**
 * A castle's plan and walls, rolled from its site's seed. The walls' block
 * is only a placeholder: the grid lends the builder each wall tile's height
 * and whether it is a parapet, and the masonry is chosen block by block
 * (`castle-masonry.ts`).
 */
export function rollAbandonedCastleLayout(
  spec: IAbandonedCastleSpec,
  seed: number,
): IAbandonedCastleLayout {
  let layouts = cache.get(spec);
  if (!layouts) {
    layouts = new Map();
    cache.set(spec, layouts);
  }
  const cached = layouts.get(seed);
  if (cached) {
    return cached;
  }
  const random = createSeededRandom(hashLatticeSeed(seed, 0, ABANDONED_CASTLE_LAYOUT_SALT));
  const plan: ICastlePlan = planCastle(spec.shape, random);
  const grid: ICastleGrid = createCastleGrid(plan.width, plan.depth);
  buildCastleWalls(
    grid,
    plan,
    spec.shape,
    { block_type: "STONE_BRICKS", height: spec.wall_height },
    random,
  );
  const layout: IAbandonedCastleLayout = { plan, grid };
  if (layouts.size >= LAYOUT_CACHE_SIZE) {
    layouts.delete(layouts.keys().next().value!);
  }
  layouts.set(seed, layout);
  return layout;
}

/** The widest a rolled castle's footprint (the castle and the ground round it) can be, in cells. */
export function abandonedCastleMaxExtent(spec: IAbandonedCastleSpec): number {
  const { shape } = spec;
  const width: number = 2 + 2 * shape.bank_width + 2 * shape.moat_width[1] + shape.castle_width[1];
  const depth: number =
    2 + shape.bank_width + 2 * shape.moat_width[1] + shape.castle_depth[1] + shape.approach_depth;
  return Math.max(width, depth);
}

/** The smallest a rolled castle's footprint can be along each side, in cells. */
export function abandonedCastleMinExtent(spec: IAbandonedCastleSpec): number {
  const { shape } = spec;
  const width: number = 2 + 2 * shape.bank_width + 2 * shape.moat_width[0] + shape.castle_width[0];
  const depth: number =
    2 + shape.bank_width + 2 * shape.moat_width[0] + shape.castle_depth[0] + shape.approach_depth;
  return Math.min(width, depth);
}

/**
 * The range of a rolled castle's footprint (the castle and the open ground
 * round it) before it is turned: west–east `width` and north–south `depth`
 * in cells (for the wiki).
 */
export function abandonedCastleFootprintRange(spec: IAbandonedCastleSpec): {
  width: [min: number, max: number];
  depth: [min: number, max: number];
} {
  const { shape } = spec;
  const width = (castle: number, moat: number): number => 2 + 2 * shape.bank_width + 2 * moat + castle;
  const depth = (castle: number, moat: number): number =>
    2 + shape.bank_width + 2 * moat + castle + shape.approach_depth;
  return {
    width: [width(shape.castle_width[0], shape.moat_width[0]), width(shape.castle_width[1], shape.moat_width[1])],
    depth: [depth(shape.castle_depth[0], shape.moat_width[0]), depth(shape.castle_depth[1], shape.moat_width[1])],
  };
}
