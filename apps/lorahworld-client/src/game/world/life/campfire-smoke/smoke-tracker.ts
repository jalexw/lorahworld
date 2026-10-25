// smoke-tracker.ts
//
// Keeps the smoking campfires current: re-picked from the campfire lights'
// per-chunk selection only when the blocks change or the viewer has walked
// a few units (`../shared/throttled-selection.ts`), each fire's plume
// fading in when picked and out when dropped (`../shared/presence-tracker.ts`)
// rather than popping.

import type { TBlockChunks } from "@/stores/block-chunks";
import { selectLoadedCampfireLights } from "@/game/world/blocks/campfire-lights";
import { createPresenceTracker, type IPresenceTracker } from "../shared/presence-tracker";
import { createThrottledSelection } from "../shared/throttled-selection";
import { MAX_SMOKE_SOURCES, smokeSourcesOf, type ISmokeSource } from "./smoke-sources";

/** The viewer must move this far (world units) before the fires are re-picked. */
export const SMOKE_RESELECT_DISTANCE = 3 as const satisfies number;
/** Seconds a plume takes to fade in when its fire is picked, or out when dropped. */
export const SMOKE_FADE_SECONDS = 2 as const satisfies number;

export interface ISmokeTracker {
  readonly sources: IPresenceTracker<ISmokeSource>;
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number, delta: number) => void;
}

export function createSmokeTracker(measure?: <R>(label: string, fn: () => R) => R): ISmokeTracker {
  const selection = createThrottledSelection(
    (block_chunks, x, y, z): ISmokeSource[] =>
      smokeSourcesOf(selectLoadedCampfireLights(block_chunks, [x, y, z], MAX_SMOKE_SOURCES), [x, y, z]),
    { initial: [], reselect_distance: SMOKE_RESELECT_DISTANCE, measure, label: "life.smoke.select" },
  );
  const sources = createPresenceTracker((source: ISmokeSource): string => source.key, SMOKE_FADE_SECONDS);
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
