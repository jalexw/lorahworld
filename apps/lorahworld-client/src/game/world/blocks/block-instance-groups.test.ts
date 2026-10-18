import { describe, expect, it } from "bun:test";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import {
  blockInstancePlacementOf,
  groupBlocksForInstancing,
  groupChunkForInstancing,
  instanceGroupKey,
} from "./block-instance-groups";
import { computeBlockInstancePlacement } from "./block-instance-placement";

function block(block_type: WorldBlockDefinition["block_type"], x: number, y: number, z: number): WorldBlockDefinition {
  return { type: "block", block_type, position: [x, y, z] };
}

describe("groupChunkForInstancing", () => {
  it("groups a chunk's blocks by type variant in block order", () => {
    const log = block("WOOD_LOG", 0, 0, 0);
    const log2 = block("WOOD_LOG", 0, 1, 0);
    const stone = block("STONE", 3, 0, 0);
    const segments = groupChunkForInstancing([log, stone, log2]);
    expect(segments.map(instanceGroupKey)).toEqual(["WOOD_LOG#0", "STONE#0"]);
    expect(segments[0]!.blocks).toEqual([log, log2]);
    expect(segments[1]!.blocks).toEqual([stone]);
  });

  it("splits flowers into their variants", () => {
    const flowers: WorldBlockDefinition[] = [];
    for (let x = 0; x < 40; x++) {
      flowers.push(block("FLOWER", x, 0, 0));
    }
    const segments = groupChunkForInstancing(flowers);
    expect(segments.length).toBeGreaterThan(1);
    for (const segment of segments) {
      for (const flower of segment.blocks) {
        expect(blockInstancePlacementOf(flower).variant).toBe(segment.variant);
      }
    }
  });
});

describe("groupBlocksForInstancing", () => {
  const home = groupChunkForInstancing([block("WOOD_LOG", 0, 0, 0), block("STONE", 3, 0, 0)]);
  const east = groupChunkForInstancing([block("WOOD_LOG", 12, 0, 0), block("WOOD_LOG", 12, 1, 0)]);

  it("gathers each group's segments across chunks, in chunk order", () => {
    const groups = groupBlocksForInstancing([home, east]);
    expect(groups.map(instanceGroupKey)).toEqual(["WOOD_LOG#0", "STONE#0"]);
    expect(groups[0]!.segments).toEqual([home[0]!.blocks, east[0]!.blocks]);
    expect(groups[0]!.count).toBe(3);
    expect(groups[1]!.segments).toEqual([home[1]!.blocks]);
  });

  it("reuses the previous group object when its segments are unchanged", () => {
    const before = groupBlocksForInstancing([home]);
    const after = groupBlocksForInstancing([home, east], before);
    // The stones did not change: same object, so their mesh skips the rewrite
    expect(after[1]).toBe(before[1]!);
    // The logs gained the east chunk's segment
    expect(after[0]).not.toBe(before[0]!);
    expect(after[0]!.segments[0]).toBe(before[0]!.segments[0]!);
  });

  it("treats an evicted chunk as a change to its groups only", () => {
    const before = groupBlocksForInstancing([home, east]);
    const after = groupBlocksForInstancing([home], before);
    expect(after[0]).not.toBe(before[0]!);
    expect(after[0]!.count).toBe(1);
    expect(after[1]).toBe(before[1]!);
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
