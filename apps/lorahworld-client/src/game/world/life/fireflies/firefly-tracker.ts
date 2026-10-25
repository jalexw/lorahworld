// firefly-tracker.ts
//
// The firefly cells around the camera, kept current from the loaded
// terrain: the cell field (`../shared/life-cell-field.ts`) re-collects
// only when the camera enters another cell or the terrain streams while
// some cell was still unloaded, and the terrain samplers are fetched only
// when a cell is actually judged. A world swap forgets every cell.

import useTerrainStore from "@/stores/useTerrainStore";
import {
  terrainOnlySampler,
  terrainSurfaceTypeSampler,
  terrainWaterSampler,
} from "@/game/world/terrain/terrain-only-sampler";
import { createLifeCellField } from "../shared/life-cell-field";
import {
  evaluateFireflyCell,
  FIREFLY_CELL_SIZE,
  type IFireflyAnchor,
  type IFireflySamplers,
} from "./firefly-field";

/** Fireflies are drawn within this distance of the camera (world units)... */
export const FIREFLY_RADIUS = 24 as const satisfies number;
/** ...fading out over the last stretch of it. */
export const FIREFLY_EDGE_FADE = 6 as const satisfies number;

export interface IFireflyTracker {
  /** Each cell's fireflies in range of (x, z); the same array while nothing changed. */
  update: (x: number, z: number, world_seed: number) => readonly (readonly IFireflyAnchor[])[];
}

export function createFireflyTracker(
  measure?: <R>(label: string, fn: () => R) => R,
): IFireflyTracker {
  let samplers: IFireflySamplers | null = null;
  let seed: number | null = null;
  const samplersNow = (): IFireflySamplers =>
    (samplers ??= {
      height: terrainOnlySampler(),
      water: terrainWaterSampler(),
      surface: terrainSurfaceTypeSampler(),
    });
  const field = createLifeCellField<IFireflyAnchor[]>({
    cell_size: FIREFLY_CELL_SIZE,
    radius: FIREFLY_RADIUS,
    evaluate: (cx, cz) => evaluateFireflyCell(cx, cz, samplersNow(), seed ?? 0),
    measure,
    label: "life.fireflies.cells",
  });
  return {
    update(x, z, world_seed) {
      if (world_seed !== seed) {
        field.clear();
        seed = world_seed;
      }
      samplers = null;
      return field.update(x, z, useTerrainStore.getState().terrain_map);
    },
  };
}
