// bee-swarm-selection.ts
//
// Which hives get bees. Only the hives near the viewer are worth animating,
// so the effect picks the nearest few within a view distance, and for each
// the flower cells its bees fly to — found with the farming registry's own
// reach rule (`findBlocksNearCell`, the hive's flower radii), so the bees
// visit exactly the flowers the server counts when it fills the hive. Pure,
// so the choice is unit-testable.

import {
  BEE_HIVE_GROWTH_STAGES,
  blockCellCenter,
  FLOWER_BLOCK_TYPES,
  getWorldBlockGrowthStage,
  type BlockCellPosition,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  BEE_HIVE_FLOWER_RADIUS,
  BEE_HIVE_FLOWER_VERTICAL_RADIUS,
  findBlocksNearCell,
  type TBlockTypeLookup,
} from "@lorahworld/common/Farming";
import type { IBeeFlightPlan } from "./bee-trip";

/** Hives further than this from the viewer (world units) have no bees drawn. */
export const BEE_VIEW_DISTANCE = 40 as const satisfies number;
/** At most this many hives have bees drawn at once. */
export const MAX_BEE_SWARMS = 12 as const satisfies number;
/** Every hive has this many bees, plus one per stage of honey... */
export const BEE_BASE_COUNT = 2 as const satisfies number;
/** ...so a full hive has the most. */
export const MAX_BEES_PER_HIVE = (BEE_BASE_COUNT + BEE_HIVE_GROWTH_STAGES - 1) satisfies number;
/** The most bees ever drawn at once. */
export const MAX_BEE_INSTANCES = (MAX_BEE_SWARMS * MAX_BEES_PER_HIVE) satisfies number;

const FLOWER_BLOCK_TYPE_SET: ReadonlySet<BlockType> = new Set<BlockType>(FLOWER_BLOCK_TYPES);

/** One hive's bees: where they live, the flowers they visit and how many there are. */
export interface IBeeSwarm extends IBeeFlightPlan {
  /** The hive's cell key, stable across selections. */
  readonly key: string;
  readonly bee_count: number;
}

/** How many bees a hive has: a couple, and one more for every stage of honey in it. */
export function beeCountForHive(hive: WorldBlockDefinition): number {
  const stage: number = getWorldBlockGrowthStage(hive) ?? 0;
  return Math.min(MAX_BEES_PER_HIVE, BEE_BASE_COUNT + Math.max(0, stage));
}

/** The blocks the bees care about in a block record. */
export interface IBeeBlocks {
  hives: WorldBlockDefinition[];
  flowers: WorldBlockDefinition[];
}

/** Every bee hive and every flower in a cell-keyed block record, in one pass. */
export function scanBeeBlocks(
  block_map: Readonly<Record<string, WorldBlockDefinition>>,
): IBeeBlocks {
  const found: IBeeBlocks = { hives: [], flowers: [] };
  for (const block of Object.values(block_map)) {
    if (block.block_type === "BEE_HIVE") {
      found.hives.push(block);
    } else if (FLOWER_BLOCK_TYPE_SET.has(block.block_type)) {
      found.flowers.push(block);
    }
  }
  return found;
}

/**
 * A block type lookup that knows only the given flowers — enough for
 * {@link findBeeHiveFlowers}, which matches nothing else, and much cheaper
 * than the whole block record's string-keyed lookup (numeric keys, no key
 * string built per cell probed).
 */
export function flowerLookupOf(flowers: readonly WorldBlockDefinition[]): TBlockTypeLookup {
  const layers = new Map<number, Map<number, Map<number, BlockType>>>();
  for (const { block_type, position } of flowers) {
    const [x, y, z] = position;
    let layer = layers.get(y);
    if (!layer) {
      layer = new Map();
      layers.set(y, layer);
    }
    let row = layer.get(x);
    if (!row) {
      row = new Map();
      layer.set(x, row);
    }
    row.set(z, block_type);
  }
  return (x, y, z) => layers.get(y)?.get(x)?.get(z);
}

/** The flower cells a hive's bees reach: the server's flower rule for filling it. */
export function findBeeHiveFlowers(
  blockTypeAt: TBlockTypeLookup,
  hive: BlockCellPosition,
): BlockCellPosition[] {
  return findBlocksNearCell(
    blockTypeAt,
    hive,
    FLOWER_BLOCK_TYPE_SET,
    BEE_HIVE_FLOWER_RADIUS,
    BEE_HIVE_FLOWER_VERTICAL_RADIUS,
  );
}

export interface IBeeSwarmSelectionOptions {
  view_distance?: number;
  limit?: number;
}

/**
 * The hives that get bees: the `limit` nearest `viewer` whose centres lie
 * within the view distance, nearest first, each with the flower cells
 * `flowersOf` gives for it (the effect caches those per block map).
 */
export function selectBeeSwarms(
  hives: readonly WorldBlockDefinition[],
  viewer: readonly [number, number, number],
  flowersOf: (hive: BlockCellPosition) => readonly BlockCellPosition[],
  { view_distance = BEE_VIEW_DISTANCE, limit = MAX_BEE_SWARMS }: IBeeSwarmSelectionOptions = {},
): IBeeSwarm[] {
  const candidates: { hive: WorldBlockDefinition; distance: number }[] = [];
  for (const hive of hives) {
    const [x, y, z] = hive.position;
    const distance: number = Math.hypot(
      blockCellCenter(x) - viewer[0],
      blockCellCenter(y) - viewer[1],
      blockCellCenter(z) - viewer[2],
    );
    if (distance <= view_distance) {
      candidates.push({ hive, distance });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.slice(0, Math.max(0, limit)).map(({ hive }) => ({
    key: hive.position.join(","),
    hive: hive.position,
    flowers: flowersOf(hive.position),
    bee_count: beeCountForHive(hive),
  }));
}
