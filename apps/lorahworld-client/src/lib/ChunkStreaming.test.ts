import { describe, expect, test } from "bun:test";
import {
  chunkIdFromPair,
  computeMissingChunkRanges,
  chunkSquareBounds,
  terrainFootprintTouchesChunkSquare,
  type IChunkRangeTuple,
} from "./ChunkStreaming";
import {
  clampRenderDistanceSetting,
  effectiveRenderDistance,
  MIN_RENDER_DISTANCE,
  MAX_RENDER_DISTANCE_SETTING,
} from "./RenderDistance";

/** Every chunk pair covered by a list of ranges, as "(x,y)" ids. */
function chunksInRanges(ranges: readonly IChunkRangeTuple[]): Set<string> {
  const chunks = new Set<string>();
  for (const range of ranges) {
    for (let x = range.min[0]; x <= range.max[0]; x++) {
      for (let y = range.min[1]; y <= range.max[1]; y++) {
        chunks.add(chunkIdFromPair(x, y));
      }
    }
  }
  return chunks;
}

describe("computeMissingChunkRanges", () => {
  test("asks for the full square when nothing is loaded", () => {
    const ranges = computeMissingChunkRanges({
      center: [0, 0],
      radius: 2,
      isChunkLoaded: () => false,
    });
    const chunks = chunksInRanges(ranges);
    expect(chunks.size).toBe(25);
    expect(chunks.has("(-2,-2)")).toBe(true);
    expect(chunks.has("(2,2)")).toBe(true);
  });

  test("skips chunks already loaded, splitting rows into segments", () => {
    const loaded = new Set(["(0,0)", "(-1,0)"]);
    const ranges = computeMissingChunkRanges({
      center: [0, 0],
      radius: 1,
      isChunkLoaded: (x, y) => loaded.has(chunkIdFromPair(x, y)),
    });
    const chunks = chunksInRanges(ranges);
    expect(chunks.size).toBe(7);
    expect(chunks.has("(0,0)")).toBe(false);
    expect(chunks.has("(-1,0)")).toBe(false);
    expect(chunks.has("(1,0)")).toBe(true);
    // Ranges never include a loaded chunk in their interior
    for (const range of ranges) {
      expect(range.min[1]).toBe(range.max[1]); // row-wise
    }
  });

  test("skips the excluded (server push) square", () => {
    const ranges = computeMissingChunkRanges({
      center: [10, 10],
      radius: 3,
      isChunkLoaded: () => false,
      exclude: { center: [10, 10], radius: 2 },
    });
    const chunks = chunksInRanges(ranges);
    // 7x7 minus the central 5x5
    expect(chunks.size).toBe(49 - 25);
    expect(chunks.has("(10,10)")).toBe(false);
    expect(chunks.has("(12,12)")).toBe(false);
    expect(chunks.has("(13,10)")).toBe(true);
    expect(chunks.has("(7,7)")).toBe(true);
  });

  test("after a crossing, excludes only the chunks entering the push square", () => {
    // Stepped east from (9,10) into (10,10): the server pushes column x=12
    // only, so a chunk missing elsewhere in its square is still queried
    const missing = new Set(["(11,9)", "(12,9)", "(13,10)"]);
    const ranges = computeMissingChunkRanges({
      center: [10, 10],
      radius: 3,
      isChunkLoaded: (x, y) => !missing.has(`(${x},${y})`),
      exclude: { center: [10, 10], radius: 2, previous_center: [9, 10] },
    });
    const chunks = chunksInRanges(ranges);
    expect(chunks.has("(11,9)")).toBe(true); // in the overlap: never re-pushed
    expect(chunks.has("(12,9)")).toBe(false); // entering range: pushed
    expect(chunks.has("(13,10)")).toBe(true); // beyond the push square
    expect(chunks.size).toBe(2);
  });

  test("returns nothing when the exclusion covers the whole request", () => {
    const ranges = computeMissingChunkRanges({
      center: [0, 0],
      radius: 2,
      isChunkLoaded: () => false,
      exclude: { center: [0, 0], radius: 5 },
    });
    expect(ranges).toEqual([]);
  });
});

describe("terrainFootprintTouchesChunkSquare", () => {
  const chunk_size = 10;

  test("keeps a tile inside the keep square and drops a far one", () => {
    const tile = { origin: [0, 0, 0] as const, width: 10, length: 10 };
    expect(
      terrainFootprintTouchesChunkSquare(tile, 0, 0, 2, chunk_size),
    ).toBe(true);
    const farTile = { origin: [100, 0, 100] as const, width: 10, length: 10 };
    expect(
      terrainFootprintTouchesChunkSquare(farTile, 0, 0, 2, chunk_size),
    ).toBe(false);
  });

  test("keeps a border cliff while either side's chunk is kept", () => {
    // A zero-width cliff standing exactly on the border between chunk (2,0)
    // and (3,0): its span touches both, so it survives while either side is
    // within the keep square — and is evicted once neither is.
    const cliff = { origin: [30, 0, 5] as const, width: 0, length: 10 };
    // Keep square reaches chunk 2 (one side of the cliff)
    expect(
      terrainFootprintTouchesChunkSquare(cliff, 0, 0, 2, chunk_size),
    ).toBe(true);
    // Keep square reaches chunk 3 (the other side)
    expect(
      terrainFootprintTouchesChunkSquare(cliff, 5, 0, 2, chunk_size),
    ).toBe(true);
    // Keep square reaches neither side
    expect(
      terrainFootprintTouchesChunkSquare(cliff, 0, 0, 1, chunk_size),
    ).toBe(false);
  });
});

describe("chunkSquareBounds", () => {
  test("is the square itself unaligned", () => {
    expect(chunkSquareBounds(3, -2, 2)).toEqual({ min_x: 1, max_x: 5, min_y: -4, max_y: 0 });
  });

  test("rounds out to whole blocks of chunks when aligned", () => {
    // Regions of 4: chunks 1..5 lie in the regions spanning 0..7, and
    // -4..0 in those spanning -4..3
    expect(chunkSquareBounds(3, -2, 2, 4)).toEqual({ min_x: 0, max_x: 7, min_y: -4, max_y: 3 });
  });
});

describe("render distance clamping", () => {
  test("clamps the stored setting into the sane range", () => {
    expect(clampRenderDistanceSetting(0)).toBe(MIN_RENDER_DISTANCE);
    expect(clampRenderDistanceSetting(7.4)).toBe(7);
    expect(clampRenderDistanceSetting(10_000)).toBe(MAX_RENDER_DISTANCE_SETTING);
    expect(clampRenderDistanceSetting(Number.NaN)).toBeGreaterThanOrEqual(
      MIN_RENDER_DISTANCE,
    );
  });

  test("the effective distance respects the server's cap", () => {
    expect(effectiveRenderDistance(8, 12)).toBe(8);
    expect(effectiveRenderDistance(20, 12)).toBe(12);
    expect(effectiveRenderDistance(20, undefined)).toBeLessThanOrEqual(20);
  });
});
