// PackedTerrainPayload.ts
//
// The `terrainLoaded` event as it travels: an OnLoadTerrainEvent with its
// bulk — every block's type and cell, every heightfield's heights, the
// chunk list — moved out of JSON into binary arrays. Socket.IO sends typed
// arrays as binary attachments, so the main thread JSON-encodes only the
// small remainder, the world worker hands the arrays over without copying
// them (transferables), and the wire carries 14 bytes a block instead of
// ~65. `packTerrainPayload` / `unpackTerrainPayload` convert, exactly: an
// unpacked payload equals the one packed.

import type { BlockType, WorldBlockDefinition } from "@/Blocks";
import type { HeightfieldTerrainDefinition, TerrainDefinition } from "../Terrain";
import type { TBinaryData } from "./binary-views";

/** A heightfield whose heights travel in the payload's `heights` array. */
export type PackedHeightfieldTerrainDefinition = Omit<HeightfieldTerrainDefinition, "heights"> & {
  /** How many of `heights` (the next ones, in terrain order) are this tile's. */
  packed_heights: number;
};

/**
 * A terrain definition as packed: heightfields whose heights are all whole
 * hundredths (as generated) have them in `heights`; anything else travels
 * as is.
 */
export type PackedTerrainDefinition =
  | TerrainDefinition
  | PackedHeightfieldTerrainDefinition;

/** A block's fields beyond its type and cell (growth stage, facing, contents, portal destination). */
export type PackedBlockExtras = Omit<WorldBlockDefinition, "type" | "block_type" | "position">;

export interface IPackedTerrainPayload<TBinary extends TBinaryData = TBinaryData> {
  type: "onLoadTerrainPacked";
  /** The chunks covered, [chunk_x, chunk_y] pairs flattened (Int32). */
  chunks: TBinary;
  terrain: PackedTerrainDefinition[];
  /** Every packed heightfield's heights in hundredths, in terrain order. */
  heights: TBinary;
  /** Int16 when every height fits (±327.67), otherwise Int32. */
  heights_bits: 16 | 32;
  /** The distinct block types; a block's type index points in here. */
  block_types: BlockType[];
  /** Each block's index into block_types (Uint16). */
  block_type_indices: TBinary;
  /** Each block's lattice cell, x, y, z (Int32). */
  block_positions: TBinary;
  /** The blocks with more than a type and a cell, by block index. */
  block_extras: [index: number, extras: PackedBlockExtras][];
}

/** A payload as packed in process: its binary sections are typed arrays over buffers of their own. */
export type TPackedTerrainPayloadArrays = IPackedTerrainPayload<
  Int32Array<ArrayBuffer> | Int16Array<ArrayBuffer> | Uint16Array<ArrayBuffer>
>;

/** The buffers to transfer (not copy) when posting a freshly packed payload to another thread. */
export function packedTerrainPayloadTransferables(payload: TPackedTerrainPayloadArrays): ArrayBuffer[] {
  return [
    payload.chunks.buffer,
    payload.heights.buffer,
    payload.block_type_indices.buffer,
    payload.block_positions.buffer,
  ];
}

/** Bytes the payload's binary sections take. */
export function packedTerrainPayloadBinaryBytes(payload: IPackedTerrainPayload): number {
  return (
    payload.chunks.byteLength +
    payload.heights.byteLength +
    payload.block_type_indices.byteLength +
    payload.block_positions.byteLength
  );
}
