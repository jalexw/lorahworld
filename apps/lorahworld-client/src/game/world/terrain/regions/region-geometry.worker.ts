// region-geometry.worker.ts
//
// The terrain worker: builds and merges terrain regions off the main
// thread. Each rebuild names a region's pieces (sending only the
// definitions it has not had, `region-piece-sync.ts`); the worker builds
// the new pieces' heightfield, quad and water geometry, merges the region
// and posts the typed arrays back as transfers, so the main thread only
// wraps them as buffer geometries (`region-geometry-builder.ts`). No
// three.js and no DOM in here — only the pure geometry modules.

import { RegionPieceCache } from "./region-piece-sync";
import { regionGeometryTransfers } from "./region-geometry";
import type {
  RegionGeometryReply,
  RegionGeometryRequest,
} from "./region-geometry-messages";

const cache = new RegionPieceCache();

function reply(message: RegionGeometryReply, transfer: Transferable[] = []): void {
  self.postMessage(message, { transfer });
}

self.onmessage = (event: MessageEvent<RegionGeometryRequest>): void => {
  const request: RegionGeometryRequest = event.data;
  if (request.type === "release") {
    cache.release(request.region);
    return;
  }
  const started: number = performance.now();
  try {
    const geometry = cache.build(request.region, request.pieces);
    reply(
      { type: "built", id: request.id, geometry, build_ms: performance.now() - started },
      regionGeometryTransfers(geometry),
    );
  } catch (error: unknown) {
    reply({
      type: "failed",
      id: request.id,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
