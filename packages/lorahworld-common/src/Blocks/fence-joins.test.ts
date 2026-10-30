import { describe, expect, test } from "bun:test";
import { blockCellKey, createWorldBlock, type WorldBlockDefinition } from "./Block";
import { getBlockTypeDefinition, isSolidBlockShape, type BlockType } from "./BlockType";
import { solidBlockCell } from "./block-collision-shapes";
import { FENCE_BLOCK_TYPES, isFenceBlockType } from "./fence-block-types";
import { doesFenceJoin, fenceJoinedSides } from "./fence-joins";

function lookup(blocks: Record<string, BlockType>) {
  return (x: number, y: number, z: number): BlockType | undefined => blocks[blockCellKey(x, y, z)];
}

describe("the fence", () => {
  test("is solid as its whole cell, so it pens a body in", () => {
    for (const block_type of FENCE_BLOCK_TYPES) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.solid).toBeTrue();
      expect(isSolidBlockShape(definition.shape)).toBeTrue();
      const block: WorldBlockDefinition = createWorldBlock(block_type, [0, 4, 0]);
      expect(solidBlockCell(block)).toEqual({ y: 4, boxes: null });
    }
  });

  test("joins other fences and walls, but not plants, stairs or air", () => {
    expect(isFenceBlockType("OAK_FENCE")).toBeTrue();
    expect(isFenceBlockType("OAK_PLANKS")).toBeFalse();
    expect(doesFenceJoin("OAK_FENCE")).toBeTrue();
    expect(doesFenceJoin("OAK_PLANKS")).toBeTrue();
    expect(doesFenceJoin("WOOD_LOG")).toBeTrue();
    expect(doesFenceJoin("COBBLESTONE")).toBeTrue();
    expect(doesFenceJoin(undefined)).toBeFalse();
    expect(doesFenceJoin("TALL_GRASS")).toBeFalse();
    expect(doesFenceJoin("LEAVES")).toBeFalse();
    expect(doesFenceJoin("STILL_WATER")).toBeFalse();
    expect(doesFenceJoin("STONE_STAIRS")).toBeFalse();
    expect(doesFenceJoin("CHEST")).toBeFalse();
  });

  test("runs its rails out of the sides something it joins stands on, at its own height", () => {
    const blockTypeAt = lookup({
      [blockCellKey(1, 0, 0)]: "OAK_FENCE", // east
      [blockCellKey(0, 0, 1)]: "OAK_PLANKS", // south
      [blockCellKey(-1, 0, 0)]: "ROSE", // west: a flower
      [blockCellKey(0, 1, -1)]: "OAK_FENCE", // north, but a block higher
    });
    expect(fenceJoinedSides(blockTypeAt, [0, 0, 0])).toEqual(["east", "south"]);
    expect(fenceJoinedSides(lookup({}), [0, 0, 0])).toEqual([]);
  });
});
