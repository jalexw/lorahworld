// bench-broadcaster.ts
//
// The walk benchmark's broadcaster: copies every event the way a world
// worker's postMessage does (so that cost lands in the tick, as in the real
// server) — terrain payloads packed and their buffers transferred, as
// PostMessageGameTickStateBroadcaster does — and keeps the terrain payloads,
// which are measured after the tick: their size, and how long the main
// thread would spend encoding each.

import type { IGameTickStateBroadcaster } from "@/game-loop";
import {
  packTerrainPayload,
  packedTerrainPayloadTransferables,
  type IPackedTerrainPayload,
  type OnLoadTerrainEvent,
} from "@lorahworld/common/Terrain";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

export interface IBenchTerrainPayload {
  event: OnLoadTerrainEvent;
  /** The payload as the main thread receives it. */
  packed: IPackedTerrainPayload;
  /** The player the payload was for (unset = the whole world). */
  to_uid?: string;
}

export interface IBenchBroadcaster {
  broadcaster: IGameTickStateBroadcaster;
  /** Terrain payloads sent since the last drain. */
  drainTerrainPayloads(): IBenchTerrainPayload[];
}

export function createBenchBroadcaster(): IBenchBroadcaster {
  let terrainPayloads: IBenchTerrainPayload[] = [];
  const noop = createNoOpGameTickStateBroadcaster();
  const copying = Object.fromEntries(
    Object.keys(noop).map((event) => [
      event,
      (payload: unknown): void => {
        structuredClone(payload);
      },
    ]),
  ) as unknown as IGameTickStateBroadcaster;
  copying.terrainLoaded = (event: OnLoadTerrainEvent, to_uid?: string): void => {
    const packed = packTerrainPayload(event);
    terrainPayloads.push({
      event,
      packed: structuredClone(packed, { transfer: packedTerrainPayloadTransferables(packed) }),
      ...(to_uid ? { to_uid } : {}),
    });
  };
  return {
    broadcaster: copying,
    drainTerrainPayloads: (): IBenchTerrainPayload[] => {
      const drained = terrainPayloads;
      terrainPayloads = [];
      return drained;
    },
  };
}
