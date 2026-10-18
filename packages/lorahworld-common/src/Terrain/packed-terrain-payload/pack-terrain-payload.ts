// pack-terrain-payload.ts
//
// OnLoadTerrainEvent → its packed form (see PackedTerrainPayload.ts).

import type { BlockType } from "@/Blocks";
import type { OnLoadTerrainEvent } from "../OnLoadTerrainEvent";
import { HEIGHTFIELD_HEIGHT_DECIMALS } from "../heightfield/heightfield-grid";
import type {
  PackedBlockExtras,
  PackedTerrainDefinition,
  TPackedTerrainPayloadArrays,
} from "./PackedTerrainPayload";

const HEIGHT_SCALE: number = 10 ** HEIGHTFIELD_HEIGHT_DECIMALS;
const INT16_MIN = -32_768;
const INT16_MAX = 32_767;

/**
 * A tile's heights as whole hundredths, or null when any of them is not
 * exactly one (unpacking would not give it back), so the tile travels as is.
 */
function heightsInHundredths(heights: readonly number[]): number[] | null {
  const scaled: number[] = new Array<number>(heights.length);
  for (let i = 0; i < heights.length; i++) {
    const height: number = heights[i]!;
    const value: number = Math.round(height * HEIGHT_SCALE);
    if (value / HEIGHT_SCALE + 0 !== height || Math.abs(value) > 2 ** 31 - 1) {
      return null;
    }
    scaled[i] = value;
  }
  return scaled;
}

/** The fields of a block beyond its type and cell, leaving out any set to undefined. */
function blockExtras(extras: Record<string, unknown>): PackedBlockExtras | null {
  let found: Record<string, unknown> | null = null;
  for (const [key, value] of Object.entries(extras)) {
    if (value !== undefined) {
      (found ??= {})[key] = value;
    }
  }
  return found as PackedBlockExtras | null;
}

export function packTerrainPayload(event: OnLoadTerrainEvent): TPackedTerrainPayloadArrays {
  const chunkPairs = event.chunks ?? [];
  const chunks = new Int32Array(chunkPairs.length * 2);
  chunkPairs.forEach(([x, y], i): void => {
    chunks[2 * i] = x;
    chunks[2 * i + 1] = y;
  });

  const hundredths: number[] = [];
  let fitsInt16 = true;
  const terrain: PackedTerrainDefinition[] = event.terrain.map((definition): PackedTerrainDefinition => {
    if (definition.geometry_type !== "heightfield") {
      return definition;
    }
    const scaled: number[] | null = heightsInHundredths(definition.heights);
    if (!scaled) {
      return definition;
    }
    for (const value of scaled) {
      hundredths.push(value);
      fitsInt16 &&= value >= INT16_MIN && value <= INT16_MAX;
    }
    const { heights: _heights, ...rest } = definition;
    return { ...rest, packed_heights: scaled.length };
  });

  const blocks = event.blocks ?? [];
  const block_types: BlockType[] = [];
  const typeIndices = new Map<BlockType, number>();
  const block_type_indices = new Uint16Array(blocks.length);
  const block_positions = new Int32Array(blocks.length * 3);
  const block_extras: [number, PackedBlockExtras][] = [];
  blocks.forEach(({ type: _type, block_type, position, ...rest }, i): void => {
    let typeIndex: number | undefined = typeIndices.get(block_type);
    if (typeIndex === undefined) {
      typeIndex = block_types.length;
      typeIndices.set(block_type, typeIndex);
      block_types.push(block_type);
    }
    block_type_indices[i] = typeIndex;
    for (let axis = 0; axis < 3; axis++) {
      block_positions[3 * i + axis] = position[axis]!;
      if (block_positions[3 * i + axis] !== position[axis]) {
        throw new TypeError(`Block cell coordinates must be 32-bit integers (got [${position.join(", ")}])`);
      }
    }
    const extras: PackedBlockExtras | null = blockExtras(rest);
    if (extras) {
      block_extras.push([i, extras]);
    }
  });

  return {
    type: "onLoadTerrainPacked",
    chunks,
    terrain,
    heights: fitsInt16 ? Int16Array.from(hundredths) : Int32Array.from(hundredths),
    heights_bits: fitsInt16 ? 16 : 32,
    block_types,
    block_type_indices,
    block_positions,
    block_extras,
  };
}
