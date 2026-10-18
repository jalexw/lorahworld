import { describe, expect, test } from "bun:test";
// The engine's own encoder, to pin down what it sends as binary
import { Parser } from "@socket.io/bun-engine/dist/parser.js";
import {
  packTerrainPayload,
  unpackTerrainPayload,
  type OnLoadTerrainEvent,
} from "@lorahworld/common/Terrain";
import { packedTerrainPayloadForSocket } from "./socket-binary";

const EVENT: OnLoadTerrainEvent = {
  type: "onLoadTerrain",
  terrain: [],
  blocks: [
    { type: "block", block_type: "STONE", position: [1, 2, 3] },
    { type: "block", block_type: "WHEAT", position: [-4, 5, -6], growth_stage: 1 },
  ],
  chunks: [[0, 0], [-1, 2]],
};

describe("packed terrain payloads on the socket", () => {
  test("the engine stringifies a plain typed array into a text frame", () => {
    // Its types admit only Buffers and strings — which is the point
    const typedArray = new Int32Array([1, -2]) as unknown as Buffer;
    const encoded: unknown = Parser.encodePacket({ type: "message", data: typedArray }, true);
    expect(encoded).toBe("41,-2");
  });

  test("every binary section goes out as binary, over the same memory", () => {
    // As the main thread receives it from the worker: typed arrays, not Buffers
    const packed = structuredClone(packTerrainPayload(EVENT));
    const emitted = packedTerrainPayloadForSocket(packed);
    for (const key of ["chunks", "heights", "block_type_indices", "block_positions"] as const) {
      const section = emitted[key] as Buffer;
      expect(Buffer.isBuffer(section)).toBe(true);
      expect(Parser.encodePacket({ type: "message", data: section }, true)).toBe(section);
      expect(section.buffer).toBe((packed[key] as ArrayBufferView).buffer);
    }
    expect(unpackTerrainPayload(emitted)).toEqual(EVENT);
  });
});
