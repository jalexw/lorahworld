import { describe, expect, it } from "bun:test";
import { createWorldBlock, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { createNearbyChunkItems, isChunkWithin } from "./nearby-chunk-items";
import { createThrottledSelection } from "./throttled-selection";

function block(x: number, y: number, z: number): WorldBlockDefinition {
  return createWorldBlock("ROSE", [x, y, z]);
}

describe("nearby chunk items", () => {
  it("tells whether a chunk's square comes within a radius", () => {
    expect(isChunkWithin(0, 0, 10, 5, 5, 1)).toBe(true);
    expect(isChunkWithin(20, 0, 10, 5, 5, 14)).toBe(false);
    expect(isChunkWithin(20, 0, 10, 5, 5, 15)).toBe(true);
  });

  it("hands back the items of the chunks near a point, each chunk derived once", () => {
    const chunks = blockChunksOf([block(1, 0, 1), block(3, 0, 2), block(55, 0, 1), block(-25, 0, 4)]);
    let derived = 0;
    const nearby = createNearbyChunkItems((chunk) => {
      derived++;
      return [...chunk.values()];
    });
    const near = nearby(chunks, 2, 2, 8);
    expect(near.map((b) => b.position[0]).sort((a, b) => a - b)).toEqual([1, 3]);
    expect(derived).toBe(3);
    // Further out reaches the other chunks, with nothing derived again
    expect(nearby(chunks, 2, 2, 60).length).toBe(4);
    expect(derived).toBe(3);
  });
});

describe("throttled selection", () => {
  it("re-selects when the blocks change or the viewer walks far enough", () => {
    let selections = 0;
    const selection = createThrottledSelection(
      (_chunks, x) => {
        selections++;
        return x;
      },
      { initial: -1, reselect_distance: 2 },
    );
    const chunks = blockChunksOf([block(1, 0, 1)]);
    expect(selection.update(chunks, 0, 0, 0)).toBe(0);
    expect(selection.changed).toBe(true);
    expect(selection.update(chunks, 1, 0, 0)).toBe(0);
    expect(selection.changed).toBe(false);
    expect(selection.update(chunks, 2.5, 0, 0)).toBe(2.5);
    expect(selection.update(blockChunksOf([block(2, 0, 2)]), 2.6, 0, 0)).toBe(2.6);
    expect(selections).toBe(3);
    selection.invalidate();
    selection.update(blockChunksOf([block(2, 0, 2)]), 2.6, 0, 0);
    expect(selections).toBe(4);
  });
});
