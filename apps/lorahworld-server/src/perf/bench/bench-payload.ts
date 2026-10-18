// bench-payload.ts
//
// What a terrain payload costs the main thread once the world worker has
// handed it over: how many bytes Socket.IO puts on the wire for it and how
// long encoding it takes — JSON for everything but the binary sections,
// which go out as attachments as they are.

import {
  packedTerrainPayloadBinaryBytes,
  type IPackedTerrainPayload,
} from "@lorahworld/common/Terrain";

export interface IMeasuredTerrainPayload {
  bytes: number;
  encode_ms: number;
}

export function measureTerrainPayload(packed: IPackedTerrainPayload): IMeasuredTerrainPayload {
  const started: number = performance.now();
  const { chunks, heights, block_type_indices, block_positions, ...json } = packed;
  // Socket.IO swaps each attachment for a placeholder in the JSON
  const placeholders = [chunks, heights, block_type_indices, block_positions].map((_, num) => ({
    _placeholder: true,
    num,
  }));
  const encoded: string = JSON.stringify({ ...json, placeholders });
  const encode_ms: number = performance.now() - started;
  return { bytes: encoded.length + packedTerrainPayloadBinaryBytes(packed), encode_ms };
}
