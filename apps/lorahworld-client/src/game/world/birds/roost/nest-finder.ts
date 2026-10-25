// nest-finder.ts
//
// The birds' nests among the loaded blocks, for the roosting kinds to come
// home to at dusk: each chunk record is filtered for its nests once
// (`createPerChunkBlockFilter`, so streaming costs the chunks that came
// and went) and only when a flock actually asks — a handful of times an
// evening — and the nearest nest within reach of where the flock gathered
// is its home.

import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";

export interface INestFinder {
  /** The floor centre of the nearest loaded nest within `radius` (on the ground plane) of (x, z), or null. */
  find(block_chunks: TBlockChunks, x: number, z: number, radius: number): readonly [number, number, number] | null;
}

/** The nearest of some nests to (x, z) within `radius`, as its cell's floor centre. */
export function nearestNest(
  nests: readonly WorldBlockDefinition[],
  x: number,
  z: number,
  radius: number,
): readonly [number, number, number] | null {
  let best: readonly [number, number, number] | null = null;
  let best_distance: number = radius;
  for (const { position } of nests) {
    const cx: number = position[0] + 0.5;
    const cz: number = position[2] + 0.5;
    const distance: number = Math.hypot(cx - x, cz - z);
    if (distance <= best_distance) {
      best_distance = distance;
      best = [cx, position[1], cz];
    }
  }
  return best;
}

export function createNestFinder(): INestFinder {
  const nestsOf = createPerChunkBlockFilter((block) => block.block_type === "BIRD_NEST");
  let last: TBlockChunks | null = null;
  let nests: WorldBlockDefinition[] = [];
  return {
    find(block_chunks, x, z, radius) {
      if (block_chunks !== last) {
        last = block_chunks;
        nests = nestsOf(block_chunks);
      }
      return nearestNest(nests, x, z, radius);
    },
  };
}
