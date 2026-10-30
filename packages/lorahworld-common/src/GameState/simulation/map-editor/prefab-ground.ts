// prefab-ground.ts
//
// Where the ground lies under a column of a live world, for a prefab's
// foundation (or a castle's plinth): the cell holding the column's lowest
// ground, read from the loaded surfaces at its four corners — or the
// fallback where no surface holds it.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import { surfaceAt, surfaceTerrainsNear } from "../../surface-terrain";

const HEIGHT_EPSILON = 1e-6;

export function prefabGroundCellY(
  state: ILorahworldServerGameState,
  chunk_size: number,
  fallback_y: number,
): (x: number, z: number) => number {
  return (x: number, z: number): number => {
    const terrains = surfaceTerrainsNear(state, chunk_size, [x, z], [x + 1, z + 1]);
    let lowest: number = Number.POSITIVE_INFINITY;
    for (const [px, pz] of [
      [x, z],
      [x + 1, z],
      [x, z + 1],
      [x + 1, z + 1],
    ] as const) {
      const height: number | undefined = surfaceAt(terrains, px, pz)?.height;
      if (height !== undefined) {
        lowest = Math.min(lowest, height);
      }
    }
    return Number.isFinite(lowest) ? Math.floor(lowest + HEIGHT_EPSILON) : fallback_y;
  };
}
