// leaf-tracker.ts
//
// Keeps the shedding canopies current from the loaded blocks: each chunk
// record's canopy undersides are found once (`../shared/nearby-chunk-items.ts`),
// the nearest re-picked only when the blocks change or the viewer has
// walked a few units (`../shared/throttled-selection.ts`), and the ground
// under each column looked up once and remembered for as long as its
// chunk record lasts.

import type { TBlockChunks } from "@/stores/block-chunks";
import { createNearbyChunkItems } from "../shared/nearby-chunk-items";
import { loadedRestingHeightAt } from "../shared/resting-height";
import { createThrottledSelection } from "../shared/throttled-selection";
import {
  canopyUndersidesOf,
  LEAF_VIEW_DISTANCE,
  selectLeafEmitters,
  type ILeafEmitter,
  type ISelectedLeafEmitter,
} from "./leaf-emitters";

/** The viewer must move this far (world units) before the canopies are re-picked. */
export const LEAF_RESELECT_DISTANCE = 3 as const satisfies number;

export interface ILeafTracker {
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number) => readonly ISelectedLeafEmitter[];
}

export function createLeafTracker(measure?: <R>(label: string, fn: () => R) => R): ILeafTracker {
  const nearby = createNearbyChunkItems((chunk) => canopyUndersidesOf(chunk.values()));
  const grounds = new WeakMap<ILeafEmitter, number>();
  const groundOf = (emitter: ILeafEmitter): number | null => {
    let ground: number | null | undefined = grounds.get(emitter);
    if (ground === undefined) {
      ground = loadedRestingHeightAt(emitter.x + 0.5, emitter.z + 0.5);
      if (ground !== null) {
        grounds.set(emitter, ground);
      }
    }
    return ground;
  };
  const selection = createThrottledSelection(
    (block_chunks, x, _y, z): readonly ISelectedLeafEmitter[] => {
      const emitters = nearby(block_chunks, x, z, LEAF_VIEW_DISTANCE);
      return emitters.length === 0 ? [] : selectLeafEmitters(emitters, x, z, groundOf);
    },
    { initial: [], reselect_distance: LEAF_RESELECT_DISTANCE, measure, label: "life.leaves.select" },
  );
  return { update: selection.update };
}
