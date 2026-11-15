// socket-binary.ts
//
// A packed terrain payload's binary sections arrive from the world worker
// as plain typed arrays. Some transports only send particular kinds of
// typed array as binary (the dedicated server's Socket.IO engine wants Node
// Buffers — see its world/socket-binary.ts), so right before a packed
// payload is emitted each section is passed through the runtime's
// `socketBinary` wrapper, when it has one.

import type { IPackedTerrainPayload, TBinaryData } from "@lorahworld/common/Terrain";
import type { IPackedMapEditedEvent } from "@lorahworld/common/SocketEvents";

export type TSocketBinaryWrapper = (data: TBinaryData) => TBinaryData;

/** The payload with every binary section wrapped, ready to emit. */
export function packedTerrainPayloadForSocket(
  payload: IPackedTerrainPayload,
  wrap: TSocketBinaryWrapper | undefined,
): IPackedTerrainPayload {
  if (!wrap) {
    return payload;
  }
  return {
    ...payload,
    chunks: wrap(payload.chunks),
    heights: wrap(payload.heights),
    block_type_indices: wrap(payload.block_type_indices),
    block_positions: wrap(payload.block_positions),
  };
}

/** A packed map edit with every binary section wrapped, ready to emit. */
export function packedMapEditedEventForSocket(
  event: IPackedMapEditedEvent,
  wrap: TSocketBinaryWrapper | undefined,
): IPackedMapEditedEvent {
  if (!wrap) {
    return event;
  }
  return {
    ...event,
    edits: packedTerrainPayloadForSocket(event.edits, wrap),
    broken: wrap(event.broken),
  };
}
