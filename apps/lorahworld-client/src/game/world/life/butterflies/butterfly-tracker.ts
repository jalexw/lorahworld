// butterfly-tracker.ts
//
// Keeps the butterflies' hosts current from the loaded blocks: the host
// flowers are found once per chunk record (`../shared/nearby-chunk-items.ts`),
// the nearest re-picked only when the blocks change or the viewer has
// walked a few units (`../shared/throttled-selection.ts`), and each host
// fades in when picked and out when dropped (`../shared/presence-tracker.ts`),
// so a butterfly never pops in or out mid-meadow.

import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import type { TBlockChunks } from "@/stores/block-chunks";
import { terrainOnlySampler } from "@/game/world/terrain/terrain-only-sampler";
import { blockGroundLift } from "@/game/world/blocks/block-ground-lift";
import { createNearbyChunkItems } from "../shared/nearby-chunk-items";
import { createPresenceTracker, type IPresenceTracker } from "../shared/presence-tracker";
import { createThrottledSelection } from "../shared/throttled-selection";
import {
  butterflyHostsOf,
  BUTTERFLY_VIEW_DISTANCE,
  selectButterflyHosts,
  type IButterflyHost,
} from "./butterfly-hosts";

/** The viewer must move this far (world units) before the hosts are re-picked. */
export const BUTTERFLY_RESELECT_DISTANCE = 3 as const satisfies number;
/** Seconds a butterfly takes to fade in when picked, or out when dropped. */
export const BUTTERFLY_FADE_SECONDS = 1.2 as const satisfies number;

export interface IButterflyTracker {
  readonly hosts: IPresenceTracker<IButterflyHost>;
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number, delta: number) => void;
}

export function createButterflyTracker(
  measure?: <R>(label: string, fn: () => R) => R,
): IButterflyTracker {
  const nearby = createNearbyChunkItems(butterflyHostsOf);
  const selection = createThrottledSelection(
    (block_chunks, x, y, z): IButterflyHost[] => {
      const flowers = nearby(block_chunks, x, z, BUTTERFLY_VIEW_DISTANCE);
      if (flowers.length === 0) {
        return [];
      }
      const ground = terrainOnlySampler();
      const liftOf = (position: BlockCellPosition): number => blockGroundLift(position, ground);
      return selectButterflyHosts(flowers, [x, y, z], liftOf);
    },
    { initial: [], reselect_distance: BUTTERFLY_RESELECT_DISTANCE, measure, label: "life.butterflies.select" },
  );
  const hosts = createPresenceTracker((host: IButterflyHost): string => host.key, BUTTERFLY_FADE_SECONDS);
  return {
    hosts,
    update(block_chunks, x, y, z, delta) {
      const picked = selection.update(block_chunks, x, y, z);
      if (selection.changed) {
        hosts.sync(picked);
      }
      hosts.step(delta);
    },
  };
}
