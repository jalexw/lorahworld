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
});
