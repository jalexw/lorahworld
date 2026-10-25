// night-index.ts
//
// Which night a world's clock is in, counted from the world's epoch: each
// night's number holds from one sunset to the next, so the whole of a night
// — dusk, midnight and dawn — shares one number however the day is cut.
// The night sky rolls its per-night dice on it (is tonight a meteor shower?
// where is its radiant? how lively is the aurora?), so every player in a
// world sees the same night. Pure.

import { SUNSET_PHASE } from "@lorahworld/common/WorldTime";

/**
 * The night `world_time_ms` falls in: night n runs from the sunset ending
 * day n − 1 (phase 0.5) to the next sunset. Day 0's afternoon is night 0.
 */
export function getNightIndex(world_time_ms: number, day_length_ms: number): number {
  if (!(day_length_ms > 0) || !Number.isFinite(world_time_ms)) {
    return 0;
  }
  return Math.floor(world_time_ms / day_length_ms + (1 - SUNSET_PHASE));
}
