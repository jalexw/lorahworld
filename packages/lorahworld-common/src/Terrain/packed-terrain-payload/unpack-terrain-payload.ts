// unpack-terrain-payload.ts
//
// A packed terrain payload (see PackedTerrainPayload.ts), as it arrived →
// the OnLoadTerrainEvent that was packed.

import type { WorldBlockDefinition } from "@/Blocks";
import type { OnLoadTerrainEvent } from "../OnLoadTerrainEvent";
import type { TerrainDefinition } from "../Terrain";
import { HEIGHTFIELD_HEIGHT_DECIMALS } from "../heightfield/heightfield-grid";
import {
  binaryAsInt16Array,
  binaryAsInt32Array,
  binaryAsUint16Array,
} from "./binary-views";
import type { IPackedTerrainPayload, PackedBlockExtras } from "./PackedTerrainPayload";

const HEIGHT_SCALE: number = 10 ** HEIGHTFIELD_HEIGHT_DECIMALS;

export function unpackTerrainPayload(payload: IPackedTerrainPayload): OnLoadTerrainEvent {
  const chunkValues = binaryAsInt32Array(payload.chunks);
  const chunks: [number, number][] = new Array(chunkValues.length >> 1);
  for (let i = 0; i < chunks.length; i++) {
    chunks[i] = [chunkValues[2 * i]!, chunkValues[2 * i + 1]!];
  }

  const heights =
    payload.heights_bits === 16
      ? binaryAsInt16Array(payload.heights)
      : binaryAsInt32Array(payload.heights);
  let next = 0;
  const terrain: TerrainDefinition[] = payload.terrain.map((definition): TerrainDefinition => {
    if (!("packed_heights" in definition)) {
      return definition;
    }
    const { packed_heights, ...rest } = definition;
    if (next + packed_heights > heights.length) {
      throw new TypeError("Packed terrain payload has fewer heights than its heightfields need");
    }
    const tileHeights: number[] = new Array<number>(packed_heights);
    for (let i = 0; i < packed_heights; i++) {
      // + 0 folds a negative zero away, exactly as the heights were rounded
      tileHeights[i] = heights[next + i]! / HEIGHT_SCALE + 0;
    }
    next += packed_heights;
    return { ...rest, heights: tileHeights };
  });
  if (next !== heights.length) {
    throw new TypeError("Packed terrain payload has more heights than its heightfields need");
  }

  const typeIndices = binaryAsUint16Array(payload.block_type_indices);
  const positions = binaryAsInt32Array(payload.block_positions);
  if (positions.length !== typeIndices.length * 3) {
    throw new TypeError("Packed terrain payload needs a cell for every block type index");
  }
  const extras = new Map<number, PackedBlockExtras>(payload.block_extras);
  const blocks: WorldBlockDefinition[] = new Array(typeIndices.length);
  for (let i = 0; i < blocks.length; i++) {
    const block_type = payload.block_types[typeIndices[i]!];
    if (block_type === undefined) {
      throw new TypeError(`Packed terrain payload block ${i} has no type`);
    }
    blocks[i] = {
      type: "block",
      block_type,
      position: [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!],
      ...extras.get(i),
    };
  }

  return { type: "onLoadTerrain", terrain, blocks, chunks };
}
