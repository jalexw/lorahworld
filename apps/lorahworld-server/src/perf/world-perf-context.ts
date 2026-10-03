// world-perf-context.ts
//
// How big a world is, for its performance report: read once a window, from
// the chunk indexes rather than by listing every terrain piece and block.

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { WorldPerfContext } from "@lorahworld/common/Perf";

function sumLengths(index: Readonly<Record<string, readonly unknown[]>>): number {
  let total = 0;
  for (const key in index) {
    total += index[key]!.length;
  }
  return total;
}

export function worldPerfContextOf(state: ILorahworldServerGameState): WorldPerfContext {
  return {
    players: state.users.length,
    mobs: Object.keys(state.mobs).length,
    projectiles: Object.keys(state.projectiles).length,
    dropped_items: Object.keys(state.dropped_items).length,
    chunks: Object.keys(state.terrain.chunks).length,
    terrains: sumLengths(state.terrain.chunks),
    blocks: sumLengths(state.blocks.chunks),
    growing_blocks: Object.keys(state.blocks.growth_progress).length,
  };
}
