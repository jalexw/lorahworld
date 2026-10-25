// throttled-selection.ts
//
// Keeps an effect's pick from the loaded blocks current without redoing it
// every frame: the frame loop hands it the block chunks and the viewer each
// frame, and it re-selects only when the chunk map is a new object (the
// store replaces it on every change) or the viewer has walked a couple of
// units since the last pick — the bees' rule (`bee-swarm-tracker.ts`).

import type { TBlockChunks } from "@/stores/block-chunks";

export interface IThrottledSelectionOptions<T> {
  /** The pick before the first selection. */
  initial: T;
  /** The viewer must move this far (world units) before re-selecting. */
  reselect_distance: number;
  /** Wraps each actual re-selection (the frame profiler's `measurePerf`). */
  measure?: <R>(label: string, fn: () => R) => R;
  label?: string;
}

export interface IThrottledSelection<T> {
  /** The current pick for these blocks and viewer (the same value while nothing changed). */
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number) => T;
  /** Whether the latest `update` re-selected. */
  readonly changed: boolean;
  /** Re-select on the next update whatever happens (a world swap). */
  invalidate: () => void;
}

export function createThrottledSelection<T>(
  select: (block_chunks: TBlockChunks, x: number, y: number, z: number) => T,
  { initial, reselect_distance, measure = (_label, fn) => fn(), label = "life.select" }: IThrottledSelectionOptions<T>,
): IThrottledSelection<T> {
  let last_chunks: TBlockChunks | null = null;
  let at_x = 0;
  let at_y = 0;
  let at_z = 0;
  let selected = false;
  let changed = false;
  let pick: T = initial;

  return {
    update(block_chunks, x, y, z) {
      changed =
        !selected ||
        block_chunks !== last_chunks ||
        Math.hypot(x - at_x, y - at_y, z - at_z) >= reselect_distance;
      if (!changed) {
        return pick;
      }
      selected = true;
      last_chunks = block_chunks;
      at_x = x;
      at_y = y;
      at_z = z;
      pick = measure(label, () => select(block_chunks, x, y, z));
      return pick;
    },
    get changed() {
      return changed;
    },
    invalidate() {
      selected = false;
    },
  };
}
