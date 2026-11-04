// spray-tracker.ts
//
// Keeps the playing fountains current: re-picked from the loaded blocks'
// per-chunk fountains only when the blocks change or the viewer has walked a
// few units (`../shared/throttled-selection.ts`), each fountain's spray
// fading in when picked and out when dropped (`../shared/presence-tracker.ts`)
// rather than popping.

import type { TBlockChunks } from "@/stores/block-chunks";
import { createPresenceTracker, type IPresenceTracker } from "../shared/presence-tracker";
import { createThrottledSelection } from "../shared/throttled-selection";
import { selectLoadedFountainSources, type IFountainSource } from "./fountain-sources";

/** The viewer must move this far (world units) before the fountains are re-picked. */
export const SPRAY_RESELECT_DISTANCE = 3 as const satisfies number;
/** Seconds a fountain's spray takes to fade in when picked, or out when dropped. */
export const SPRAY_FADE_SECONDS = 1.5 as const satisfies number;

export interface ISprayTracker {
  readonly sources: IPresenceTracker<IFountainSource>;
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number, delta: number) => void;
}

export function createSprayTracker(measure?: <R>(label: string, fn: () => R) => R): ISprayTracker {
  const selection = createThrottledSelection(
    (block_chunks, x, y, z): IFountainSource[] => selectLoadedFountainSources(block_chunks, [x, y, z]),
    { initial: [], reselect_distance: SPRAY_RESELECT_DISTANCE, measure, label: "life.spray.select" },
  );
  const sources = createPresenceTracker((source: IFountainSource): string => source.key, SPRAY_FADE_SECONDS);
  return {
    sources,
    update(block_chunks, x, y, z, delta) {
      const picked = selection.update(block_chunks, x, y, z);
      if (selection.changed) {
        sources.sync(picked);
      }
      sources.step(delta);
    },
  };
}
