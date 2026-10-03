import { describe, expect, test } from "bun:test";
import {
  blockChunksChangedSince,
  createEmptyWorldBlockData,
  createWorldBlock,
  getBlockChunkRevision,
  removeWorldBlock,
  setWorldBlock,
} from "@/Blocks";
import { FLOWER_BLOCK_TYPES } from "@/Blocks/flower-block-types";
import { blockTypeLookupOf, findBlocksNearCell } from "@/Farming/farm-surroundings";
import { countBlocksNearCellCached } from "./simulation/nearby-block-counts";
import type { BlockType } from "@/Blocks/BlockType";
import type { BlockCellPosition } from "@/Blocks/Block";

const CHUNK = 10;
const FLOWERS: ReadonlySet<BlockType> = new Set(FLOWER_BLOCK_TYPES);
const HIVE: BlockCellPosition = [4, 3, 4];
const flower = FLOWER_BLOCK_TYPES[0]!;

describe("block chunk revisions", () => {
  test("every edit stamps its chunk with the record's revision", () => {
    const data = createEmptyWorldBlockData();
    expect(getBlockChunkRevision(data, "(0,0)")).toBe(0);
    setWorldBlock(data, createWorldBlock("STONE", [1, 0, 1]), CHUNK);
    setWorldBlock(data, createWorldBlock("STONE", [15, 0, 1]), CHUNK);
    expect(getBlockChunkRevision(data, "(0,0)")).toBe(1);
    expect(getBlockChunkRevision(data, "(1,0)")).toBe(2);
    removeWorldBlock(data, [1, 0, 1], CHUNK);
    expect(getBlockChunkRevision(data, "(0,0)")).toBe(3);
    expect(blockChunksChangedSince(data, 2)).toEqual(["(0,0)"]);
    // A copy (a world worker's) knows nothing of the original's edits
    expect(getBlockChunkRevision(structuredClone(data), "(0,0)")).toBe(0);
  });
});

describe("countBlocksNearCellCached", () => {
  function count(data: ReturnType<typeof createEmptyWorldBlockData>): number {
    return countBlocksNearCellCached(data, blockTypeLookupOf(data.blocks), CHUNK, HIVE, FLOWERS, 5, 3);
  }

  test("matches a full count, and follows edits near the cell", () => {
    const data = createEmptyWorldBlockData();
    setWorldBlock(data, createWorldBlock(flower, [6, 3, 6]), CHUNK);
    setWorldBlock(data, createWorldBlock(flower, [-1, 2, 8]), CHUNK);
    const exact = (): number =>
      findBlocksNearCell(blockTypeLookupOf(data.blocks), HIVE, FLOWERS, 5, 3).length;
    expect(count(data)).toBe(2);
    expect(count(data)).toBe(exact());
    // A flower planted in a neighbouring chunk, still within reach
    setWorldBlock(data, createWorldBlock(flower, [9, 4, 0]), CHUNK);
    expect(count(data)).toBe(3);
    removeWorldBlock(data, [6, 3, 6], CHUNK);
    expect(count(data)).toBe(2);
    expect(count(data)).toBe(exact());
  });

  test("serves the cached count while nothing near the cell changes", () => {
    const data = createEmptyWorldBlockData();
    setWorldBlock(data, createWorldBlock(flower, [6, 3, 6]), CHUNK);
    expect(count(data)).toBe(1);
    // Sneak a flower in without the helpers: only a recount would see it
    data.blocks["5,3,5"] = createWorldBlock(flower, [5, 3, 5]);
    expect(count(data)).toBe(1);
    // An edit far away (another chunk) keeps the cache...
    setWorldBlock(data, createWorldBlock("STONE", [40, 0, 40]), CHUNK);
    expect(count(data)).toBe(1);
    // ...one in a chunk the reach overlaps recounts
    setWorldBlock(data, createWorldBlock("STONE", [-3, 0, 0]), CHUNK);
    expect(count(data)).toBe(2);
  });
});
