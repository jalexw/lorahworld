import { describe, expect, it } from "bun:test";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import {
  blockInstancePlacementOf,
  groupBlocksForInstancing,
  instanceGroupKey,
} from "./block-instance-groups";
import { computeBlockInstancePlacement } from "./block-instance-placement";

function block(block_type: WorldBlockDefinition["block_type"], x: number, y: number, z: number): WorldBlockDefinition {
  return { type: "block", block_type, position: [x, y, z] };
}

describe("groupBlocksForInstancing", () => {
  const log = block("WOOD_LOG", 0, 0, 0);
  const log2 = block("WOOD_LOG", 0, 1, 0);
  const stone = block("STONE", 3, 0, 0);

  it("groups blocks by type variant in block order", () => {
    const groups = groupBlocksForInstancing([log, stone, log2]);
    expect(groups.map(instanceGroupKey)).toEqual(["WOOD_LOG#0", "STONE#0"]);
    expect(groups[0]!.blocks).toEqual([log, log2]);
    expect(groups[1]!.blocks).toEqual([stone]);
  });

  it("reuses the previous group object when its blocks are unchanged", () => {
    const before = groupBlocksForInstancing([log, stone, log2]);
    const placed = block("STONE", 4, 0, 0);
    const after = groupBlocksForInstancing([log, stone, log2, placed], before);
    // The logs did not change: same object, so their mesh skips the rewrite.
    expect(after[0]).toBe(before[0]!);
    // The stones did: a new group with the placed block.
    expect(after[1]).not.toBe(before[1]!);
    expect(after[1]!.blocks).toEqual([stone, placed]);
  });

  it("treats a removed block as a change to its group only", () => {
    const before = groupBlocksForInstancing([log, stone, log2]);
    const after = groupBlocksForInstancing([log, stone], before);
    expect(after[0]).not.toBe(before[0]!);
    expect(after[0]!.blocks).toEqual([log]);
    expect(after[1]).toBe(before[1]!);
  });

  it("splits flowers into their variants", () => {
    const flowers: WorldBlockDefinition[] = [];
    for (let x = 0; x < 40; x++) {
      flowers.push(block("FLOWER", x, 0, 0));
    }
    const groups = groupBlocksForInstancing(flowers);
    expect(groups.length).toBeGreaterThan(1);
    for (const group of groups) {
      for (const flower of group.blocks) {
        expect(blockInstancePlacementOf(flower).variant).toBe(group.variant);
      }
    }
  });
});

describe("blockInstancePlacementOf", () => {
  it("matches the pure placement and caches it per block definition", () => {
    const flower = block("FLOWER", 7, 2, -9);
    const placement = blockInstancePlacementOf(flower);
    expect(placement).toEqual(computeBlockInstancePlacement("FLOWER", [7, 2, -9]));
    expect(blockInstancePlacementOf(flower)).toBe(placement);
  });
});
