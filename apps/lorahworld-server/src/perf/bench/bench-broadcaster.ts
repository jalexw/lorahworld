// bench-broadcaster.ts
//
// The walk benchmark's broadcaster: copies every event the way a world
// worker's postMessage does (so that cost lands in the tick, as in the real
// server) and keeps the terrain payloads, which are measured after the tick
// — their JSON size, and how long the main thread would spend encoding each.

import type { IGameTickStateBroadcaster } from "@/game-loop";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

export interface IBenchBroadcaster {
  broadcaster: IGameTickStateBroadcaster;
  /** Terrain payloads sent since the last drain. */
  drainTerrainPayloads(): OnLoadTerrainEvent[];
}

export function createBenchBroadcaster(): IBenchBroadcaster {
  let terrainPayloads: OnLoadTerrainEvent[] = [];
  const noop = createNoOpGameTickStateBroadcaster();
  const copying = Object.fromEntries(
    Object.keys(noop).map((event) => [
      event,
      (payload: unknown): void => {
        structuredClone(payload);
      },
    ]),
  ) as unknown as IGameTickStateBroadcaster;
  copying.terrainLoaded = (event: OnLoadTerrainEvent): void => {
    terrainPayloads.push(structuredClone(event));
  };
  return {
    broadcaster: copying,
    drainTerrainPayloads: (): OnLoadTerrainEvent[] => {
      const drained = terrainPayloads;
      terrainPayloads = [];
      return drained;
    },
  };
}
