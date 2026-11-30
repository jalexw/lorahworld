import { describe, expect, it } from "bun:test";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import type { HeightfieldTerrainDefinition, TerrainDefinition } from "@/Terrain";
import type { OnLoadTerrainEvent } from "../OnLoadTerrainEvent";
import { SmoothBiomesTerrainGenerator } from "../ChunkTerrainGenerator/biomes";
import type { TBinaryData } from "./binary-views";
import {
  packedTerrainPayloadBinaryBytes,
  packedTerrainPayloadTransferables,
  type IPackedTerrainPayload,
  type TPackedTerrainPayloadArrays,
} from "./PackedTerrainPayload";
import { packTerrainPayload } from "./pack-terrain-payload";
import { unpackTerrainPayload } from "./unpack-terrain-payload";

const config = { ...MockServerConfig, chunk_size: 10 };

/** A few chunks of the default world (out past the spawn town), with their generated blocks. */
function generatedPayload(): OnLoadTerrainEvent {
  const terrain: TerrainDefinition[] = [];
  const blocks: WorldBlockDefinition[] = [];
  const chunks: [number, number][] = [];
  const context = { config, seed: 1234, isTerrainIdTaken: () => false };
  for (let x = 12; x <= 14; x++) {
    for (let y = -2; y <= 0; y++) {
      const chunk = new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: 10 });
      terrain.push(...SmoothBiomesTerrainGenerator.generateChunkTerrain(chunk, context));
      blocks.push(...(SmoothBiomesTerrainGenerator.generateChunkBlocks?.(chunk, context) ?? []));
      chunks.push([x, y]);
    }
  }
  return { type: "onLoadTerrain", terrain, blocks, chunks };
}

function heightfields(event: OnLoadTerrainEvent): HeightfieldTerrainDefinition[] {
  return event.terrain.filter(
    (t): t is HeightfieldTerrainDefinition => t.geometry_type === "heightfield",
  );
}

/** The payload as Socket.IO delivers it: the JSON part re-parsed, binaries swapped for `wire(binary)`. */
function overTheWire(
  packed: TPackedTerrainPayloadArrays,
  wire: (binary: ArrayBufferView) => TBinaryData,
): IPackedTerrainPayload {
  const { chunks, heights, block_type_indices, block_positions, ...json } = packed;
  return {
    ...JSON.parse(JSON.stringify(json)),
    chunks: wire(chunks),
    heights: wire(heights),
    block_type_indices: wire(block_type_indices),
    block_positions: wire(block_positions),
  };
}

/** A browser's Socket.IO hands binaries over as plain ArrayBuffers. */
function asArrayBuffer(binary: ArrayBufferView): ArrayBuffer {
  return new Uint8Array(binary.buffer, binary.byteOffset, binary.byteLength).slice().buffer;
}

/** Node's hands over Buffers, often slices of a pool at odd offsets. */
function atOddOffset(binary: ArrayBufferView): Uint8Array {
  const pool = new Uint8Array(binary.byteLength + 3);
  pool.set(new Uint8Array(binary.buffer, binary.byteOffset, binary.byteLength), 1);
  return pool.subarray(1, 1 + binary.byteLength);
}

describe("packed terrain payloads", () => {
  it("unpack to exactly the generated payload, every height bit for bit", () => {
    const event = generatedPayload();
    expect(heightfields(event).length).toBe(9);
    expect(event.blocks!.length).toBeGreaterThan(0);
    const packed = packTerrainPayload(event);
    // Generated heights are whole hundredths: they all travel packed
    expect(packed.terrain.every((t) => "packed_heights" in t)).toBe(true);
    const unpacked = unpackTerrainPayload(packed);
    expect(unpacked).toEqual(event);
    const sent = heightfields(event).flatMap((t) => t.heights);
    const received = heightfields(unpacked).flatMap((t) => t.heights);
    expect(received.every((height, i) => Object.is(height, sent[i]))).toBe(true);
  });

  it("survive the wire as browser ArrayBuffers and as unaligned Node buffers", () => {
    const event = generatedPayload();
    for (const wire of [asArrayBuffer, atOddOffset]) {
      expect(unpackTerrainPayload(overTheWire(packTerrainPayload(event), wire))).toEqual(event);
    }
  });

  it("carry the fields a block has beyond its type and cell", () => {
    const blocks: WorldBlockDefinition[] = [
      createWorldBlock("STONE", [1, 2, 3]),
      createWorldBlock("WHEAT", [4, 5, -6], { growth_stage: 2 }),
      createWorldBlock("STONE_STAIRS", [-7, 8, 9], { facing: "east" }),
      createWorldBlock("CHEST", [10, 11, 12]),
      createWorldBlock("PORTAL", [0, 64, 0], { portal_destination: "far_realm" }),
      createWorldBlock("STONE", [-2_000_000, -64, 2_000_000]),
    ];
    const event: OnLoadTerrainEvent = { type: "onLoadTerrain", terrain: [], blocks, chunks: [] };
    const packed = packTerrainPayload(event);
    expect(packed.block_types).toEqual(["STONE", "WHEAT", "STONE_STAIRS", "CHEST", "PORTAL"]);
    expect(packed.block_extras.map(([index]) => index)).toEqual([1, 2, 3, 4]);
    expect(unpackTerrainPayload(overTheWire(packed, asArrayBuffer))).toEqual(event);
  });

  it("send heights that are not whole hundredths as they are, and big ones as Int32", () => {
    const [tile] = heightfields(generatedPayload());
    const odd: HeightfieldTerrainDefinition = { ...tile!, id: "odd", heights: tile!.heights.map((h) => h + 0.001) };
    const tall: HeightfieldTerrainDefinition = { ...tile!, id: "tall", heights: tile!.heights.map((h) => h + 400) };
    const event: OnLoadTerrainEvent = { type: "onLoadTerrain", terrain: [odd, tall], blocks: [], chunks: [[0, 0]] };
    const packed = packTerrainPayload(event);
    expect("heights" in packed.terrain[0]!).toBe(true);
    expect("packed_heights" in packed.terrain[1]!).toBe(true);
    expect(packed.heights_bits).toBe(32);
    expect(unpackTerrainPayload(overTheWire(packed, atOddOffset))).toEqual(event);
  });

  it("transfer four whole buffers of their own, and shrink the bulk to binary", () => {
    const event = generatedPayload();
    const packed = packTerrainPayload(event);
    const buffers = packedTerrainPayloadTransferables(packed);
    expect(new Set(buffers).size).toBe(4);
    const views = [packed.chunks, packed.heights, packed.block_type_indices, packed.block_positions];
    for (const view of views) {
      expect(view.byteOffset).toBe(0);
      expect(view.byteLength).toBe(view.buffer.byteLength);
    }
    const { chunks: _c, heights: _h, block_type_indices: _t, block_positions: _p, ...json } = packed;
    const packedBytes: number = JSON.stringify(json).length + packedTerrainPayloadBinaryBytes(packed);
    expect(packedBytes).toBeLessThan(JSON.stringify(event).length / 2);
  });

  it("refuse block cells that are not 32-bit integers", () => {
    const block = { ...createWorldBlock("STONE", [0, 0, 0]), position: [0.5, 0, 0] as [number, number, number] };
    expect(() =>
      packTerrainPayload({ type: "onLoadTerrain", terrain: [], blocks: [block], chunks: [] }),
    ).toThrow(TypeError);
  });
});
