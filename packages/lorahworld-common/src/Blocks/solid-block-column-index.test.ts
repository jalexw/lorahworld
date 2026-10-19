import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "./Block";
import { SolidBlockColumnIndex } from "./solid-block-column-index";

describe("SolidBlockColumnIndex chunk by chunk", () => {
  it("indexes a chunk's solid blocks, replaces them and forgets them", () => {
    const index = new SolidBlockColumnIndex();
    index.setChunkBlocks("(0,0)", [
      createWorldBlock("STONE", [1, 2, 1]),
      createWorldBlock("STONE", [1, 0, 1]),
      // Not solid: never a cell
      createWorldBlock("TALL_GRASS", [2, 0, 2]),
    ]);
    expect(index.cellsInColumn(1, 1)?.map((cell) => cell.y)).toEqual([0, 2]);
    expect(index.cellsInColumn(2, 2)).toBeUndefined();

    index.setChunkBlocks("(1,0)", [createWorldBlock("DIRT", [12, 0, 1])]);
    index.setChunkBlocks("(0,0)", [createWorldBlock("STONE", [3, 0, 3])]);
    expect(index.cellsInColumn(1, 1)).toBeUndefined();
    expect(index.cellsInColumn(3, 3)?.map((cell) => cell.y)).toEqual([0]);

    index.removeChunk("(0,0)");
    expect(index.cellsInColumn(3, 3)).toBeUndefined();
    expect(index.cellsInColumn(12, 1)?.map((cell) => cell.y)).toEqual([0]);
  });
});
