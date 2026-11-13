// socket-binary.ts
//
// The game server's Socket.IO engine (@socket.io/bun-engine) sends a packet
// as binary only when it is a Node Buffer: any other typed array is turned
// into a string and goes out as a text frame, which the client's decoder —
// still waiting for the binary attachments the header announced — rejects
// as a parse error and drops the connection. A packed terrain payload's
// sections arrive from the world worker as plain typed arrays (structured
// clone makes a Buffer a Uint8Array), so they are wrapped as Buffers over
// the same memory right before they are emitted: the world runtime hands
// `asSocketBinary` to the game server as its `socketBinary` wrapper.

import type { IPackedTerrainPayload, TBinaryData } from "@lorahworld/common/Terrain";
import { packedTerrainPayloadForSocket as wrapPackedTerrainPayload } from "@lorahworld/game-server/world/socket-binary";

/** A Buffer over the same bytes (no copy), as the Socket.IO engine needs binary to be. */
export function asSocketBinary(data: TBinaryData): Buffer {
  if (Buffer.isBuffer(data)) {
    return data;
  }
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
  return Buffer.from(data);
}

/** The payload with every binary section a Buffer, ready to emit. */
export function packedTerrainPayloadForSocket(payload: IPackedTerrainPayload): IPackedTerrainPayload {
  return wrapPackedTerrainPayload(payload, asSocketBinary);
}
