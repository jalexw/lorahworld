import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { blockChunksOf, withCellEdits } from "@/stores/block-chunks";
import { createSolidColumnLookup, solidColumnKey, solidColumnsOfChunk } from "./solid-columns";

describe("solid columns", () => {
  it("lists a chunk's solid cells per column, ascending, and lets leaves and plants through", () => {
    const columns = solidColumnsOfChunk([
      createWorldBlock("STONE", [1, 7, 2]),
      createWorldBlock("WOOD_LOG", [1, 3, 2]),
      createWorldBlock("LEAVES", [1, 9, 2]),
      createWorldBlock("TALL_GRASS", [1, 4, 2]),
      createWorldBlock("STONE_STAIRS", [-3, 0, 4]),
    ]);
    expect(columns.get(solidColumnKey(1, 2))).toEqual([3, 7]);
    expect(columns.get(solidColumnKey(-3, 4))).toEqual([0]);
    expect(columns.size).toBe(2);
  });

  it("keeps neighbouring and negative columns apart", () => {
    const keys = new Set<number>();
    for (let x = -12; x <= 12; x++) {
      for (let z = -12; z <= 12; z++) {
        keys.add(solidColumnKey(x, z));
      }
    }
    expect(keys.size).toBe(25 * 25);
  });

  it("looks a column up in the loaded chunks, indexing each chunk record once", () => {
    const lookup = createSolidColumnLookup();
    const chunks = blockChunksOf([
      createWorldBlock("STONE", [2, 10, 3]),
      createWorldBlock("STONE", [25, 4, -7]),
    ]);
    expect(lookup(chunks, 2, 3)).toEqual([10]);
    expect(lookup(chunks, 25, -7)).toEqual([4]);
    expect(lookup(chunks, 2, 4)).toBeUndefined();
    expect(lookup(chunks, 500, 500)).toBeUndefined(); // not loaded
    // The same record answers from its index; an edit makes a new record
    const first = lookup(chunks, 2, 3);
    expect(lookup(chunks, 2, 3)).toBe(first);
    const edited = withCellEdits(chunks, [[[2, 12, 3], createWorldBlock("STONE", [2, 12, 3])]]);
    expect(lookup(edited, 2, 3)).toEqual([10, 12]);
    expect(lookup(chunks, 2, 3)).toEqual([10]);
  });
});
