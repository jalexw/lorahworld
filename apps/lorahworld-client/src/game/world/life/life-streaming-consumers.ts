// life-streaming-consumers.ts
//
// What the ambient life recomputes when streaming changes the block store:
// the butterflies' host flowers, the shedding canopies, the smoking
// campfires and the playing fountains — each picked from per-chunk caches, so a streamed chunk costs
// itself. Run outside React, as the effects run it each frame, for the
// sprint streaming benchmark's consumers (`world-session/sprint-streaming/`)
// to time alongside the bees and the campfire lights.

import type { TBlockChunks } from "@/stores/block-chunks";
import { createButterflyTracker } from "./butterflies/butterfly-tracker";
import { createLeafTracker } from "./falling-leaves/leaf-tracker";
import { createSmokeTracker } from "./campfire-smoke/smoke-tracker";
import { createSprayTracker } from "./fountain-spray/spray-tracker";

export interface ILifeStreamingConsumers {
  /** Re-pick every effect's sources for these blocks and viewer; returns how many each picked. */
  update: (block_chunks: TBlockChunks, x: number, y: number, z: number) => ILifeStreamingPicks;
}

export interface ILifeStreamingPicks {
  butterflies: number;
  leaf_emitters: number;
  smoke_sources: number;
  fountains: number;
}

export function createLifeStreamingConsumers(): ILifeStreamingConsumers {
  const butterflies = createButterflyTracker();
  const leaves = createLeafTracker();
  const smoke = createSmokeTracker();
  const spray = createSprayTracker();
  return {
    update(block_chunks, x, y, z) {
      butterflies.update(block_chunks, x, y, z, 0);
      const emitters = leaves.update(block_chunks, x, y, z);
      smoke.update(block_chunks, x, y, z, 0);
      spray.update(block_chunks, x, y, z, 0);
      return {
        butterflies: butterflies.hosts.entries.length,
        leaf_emitters: emitters.length,
        smoke_sources: smoke.sources.entries.length,
        fountains: spray.sources.entries.length,
      };
    },
  };
}
