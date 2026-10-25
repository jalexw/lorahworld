import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { createNestFinder, nearestNest } from "./nest-finder";

describe("the nest finder", () => {
  const nests = [createWorldBlock("BIRD_NEST", [10, 8, 10]), createWorldBlock("BIRD_NEST", [-20, 6, 4])];

  it("finds the nearest nest within reach, as its floor centre", () => {
    expect(nearestNest(nests, 0, 0, 48)).toEqual([10.5, 8, 10.5]);
    expect(nearestNest(nests, -18, 2, 48)).toEqual([-19.5, 6, 4.5]);
    expect(nearestNest(nests, 200, 0, 48)).toBeNull();
  });

  it("looks only at the nests among the loaded blocks", () => {
    const finder = createNestFinder();
    const chunks = blockChunksOf([
      ...nests,
      createWorldBlock("LEAVES", [10, 7, 10]),
      createWorldBlock("BEE_HIVE", [2, 3, 2]),
    ]);
    expect(finder.find(chunks, 2, 2, 48)).toEqual([10.5, 8, 10.5]);
    expect(finder.find(blockChunksOf([]), 2, 2, 48)).toBeNull();
  });
});
