import { DefaultChunkSize } from "@/LorahworldServerConfig";
import { describe, expect, test } from "bun:test";
import ChunkCoordinates from "./ChunkCoordinates";

const CHUNK_SIZE = DefaultChunkSize;

function expectCorrectChunk(
  position: [number, number, number],
  expected: [number, number],
): void {
  const chunk = ChunkCoordinates.fromWorldPositionTuple(position, CHUNK_SIZE);
  expect(position).toBeArrayOfSize(3);
  expect(expected).toBeArrayOfSize(2);
  expect(chunk.x).toBe(expected[0]);
  expect(chunk.y).toBe(expected[1]);
}

describe("Chunk Coordinates", () => {
  test("default chunk size is a positive number", () => {
    expect(CHUNK_SIZE).toBeNumber();
    expect(isNaN(CHUNK_SIZE)).toBeFalse();
    expect(CHUNK_SIZE).toBeGreaterThan(0);
  });

  test("world origin is in chunk (0, 0)", () => {
    expectCorrectChunk([0, 0, 0], [0, 0]);
  });

  test("midpoint of chunk is within first chunk still", () => {
    expectCorrectChunk([CHUNK_SIZE / 2, 0, CHUNK_SIZE / 2], [0, 0]);
  });

  test("adding chunk size to x dimension moves to next chunk", () => {
    expectCorrectChunk([CHUNK_SIZE, 0, 0], [1, 0]);
    expectCorrectChunk([CHUNK_SIZE * 2, 0, 0], [2, 0]);
    expectCorrectChunk([CHUNK_SIZE * 3, 0, 0], [3, 0]);
  });

  test("subtracting chunk size from x dimension moves to next chunk", () => {
    expectCorrectChunk([CHUNK_SIZE * -1, 0, 0], [-1, 0]);
    expectCorrectChunk([CHUNK_SIZE * -2, 0, 0], [-2, 0]);
    expectCorrectChunk([CHUNK_SIZE * -3, 0, 0], [-3, 0]);
  });

  test("error will be thrown attempting to pass decimal chunk coordinates", () => {
    let errorCaught = false;
    try {
      new ChunkCoordinates({
        chunk_x: 0.5,
        chunk_y: 4.24,
        chunk_size: CHUNK_SIZE,
      });
    } catch (e: unknown) {
      errorCaught = true;
    }
    expect(errorCaught).toBeTrue();
  });
});

describe("Chunk ID", () => {
  test("chunk at x=0, y=0 is (0,0)", () => {
    const chunk = new ChunkCoordinates({
      chunk_x: 0.0,
      chunk_y: 0.0,
      chunk_size: CHUNK_SIZE,
    });
    expect(chunk.chunk_id).toBe("(0,0)");
  });

  test("chunk at x=-4, y=-2 is (-4,-2)", () => {
    const chunk = new ChunkCoordinates({
      chunk_x: -4.0,
      chunk_y: -2.0,
      chunk_size: CHUNK_SIZE,
    });
    expect(chunk.chunk_id).toBe("(-4,-2)");
  });
});
