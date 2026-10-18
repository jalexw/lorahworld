// bee-swarm-tracker.ts
//
// Keeps the bee swarm selection current without redoing it every frame.
// The frame loop hands it the block chunks and the viewer's position each
// frame; it re-selects only when the chunk map is a new object (the store
// replaces it on every change) or the viewer has moved a couple of units
// since the last selection. Each chunk's record is scanned once for its
// hives and flowers (a streamed chunk costs itself, not every loaded
// block); a hive's flower cells are then cached until the blocks next
// change, so walking about only re-ranks the hives already found and looks
// up flowers for hives that newly come into range.

import type {
  BlockCellPosition,
  WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { TBlockTypeLookup } from "@lorahworld/common/Farming";
import { createPerChunkDerivation, type TBlockChunks } from "@/stores/block-chunks";
import {
  findBeeHiveFlowers,
  flowerLookupOf,
  scanBeeBlocks,
  selectBeeSwarms,
  type IBeeBlocks,
  type IBeeSwarm,
  type IBeeSwarmSelectionOptions,
} from "./bee-swarm-selection";

/** The viewer must move this far (world units) before the hives are re-ranked. */
export const BEE_RESELECT_DISTANCE = 2 as const satisfies number;

export interface IBeeSwarmTracker {
  /** The current selection for these blocks and viewer (the same array while nothing changed). */
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number) => readonly IBeeSwarm[];
}

/** Every hive and flower in the loaded chunks, each chunk scanned once. */
function beeBlocksOf(
  scanChunks: (chunks: TBlockChunks) => IBeeBlocks[],
  block_chunks: TBlockChunks,
): IBeeBlocks {
  const found: IBeeBlocks = { hives: [], flowers: [] };
  for (const chunk of scanChunks(block_chunks)) {
    found.hives.push(...chunk.hives);
    found.flowers.push(...chunk.flowers);
  }
  return found;
}

export interface IBeeSwarmTrackerOptions {
  /** How many hives, and how far away, get bees (the selection's defaults otherwise). */
  selection?: IBeeSwarmSelectionOptions;
  reselect_distance?: number;
  /**
   * Wraps each actual re-selection (not the cheap per-frame check), e.g.
   * the frame profiler's `measurePerf`; by default it just runs it.
   */
  measure?: <T>(label: string, fn: () => T) => T;
}

export function createBeeSwarmTracker({
  selection = {},
  reselect_distance = BEE_RESELECT_DISTANCE,
  measure = (_label, fn) => fn(),
}: IBeeSwarmTrackerOptions = {}): IBeeSwarmTracker {
  let last_block_chunks: TBlockChunks | null = null;
  const scanChunks = createPerChunkDerivation((chunk) => scanBeeBlocks(chunk.values()));
  let found: IBeeBlocks = { hives: [], flowers: [] };
  // Built the first time a hive in range needs its flowers, per block map
  let flowerAt: TBlockTypeLookup | null = null;
  const flower_cache = new Map<string, readonly BlockCellPosition[]>();
  const flowersOf = (hive: BlockCellPosition): readonly BlockCellPosition[] => {
    const key: string = hive.join(",");
    let flowers = flower_cache.get(key);
    if (!flowers) {
      flowerAt ??= flowerLookupOf(found.flowers);
      flowers = findBeeHiveFlowers(flowerAt, hive);
      flower_cache.set(key, flowers);
    }
    return flowers;
  };
  let selected_at: [number, number, number] | null = null;
  let swarms: readonly IBeeSwarm[] = [];

  return {
    update(block_chunks, x, y, z) {
      const map_changed: boolean = block_chunks !== last_block_chunks;
      const moved: boolean =
        selected_at === null ||
        Math.hypot(x - selected_at[0], y - selected_at[1], z - selected_at[2]) >=
          reselect_distance;
      if (!map_changed && !moved) {
        return swarms;
      }
      const viewer: [number, number, number] = [x, y, z];
      selected_at = viewer;
      swarms = measure("bees.select", (): readonly IBeeSwarm[] => {
        if (map_changed) {
          last_block_chunks = block_chunks;
          found = beeBlocksOf(scanChunks, block_chunks);
          flowerAt = null;
          flower_cache.clear();
        }
        return found.hives.length === 0
          ? []
          : selectBeeSwarms(found.hives, viewer, flowersOf, selection);
      });
      return swarms;
    },
  };
}
