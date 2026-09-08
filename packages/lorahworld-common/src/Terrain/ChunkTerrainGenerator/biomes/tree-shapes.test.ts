import { describe, it, expect } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  TREE_CHUNK_EDGE_MARGIN,
  TREE_KIND_DEFINITIONS,
  TREE_KINDS,
  treeBlocks,
  treeCountForRoll,
} from "./index";

describe("tree shapes", () => {
  it("keeps every canopy layer within the chunk edge margin and above the ground", () => {
    for (const kind of TREE_KINDS) {
      const definition = TREE_KIND_DEFINITIONS[kind];
      expect(definition.kind).toBe(kind);
      const [min, max] = definition.trunk_height;
      expect(min).toBeGreaterThanOrEqual(1);
      expect(max).toBeGreaterThanOrEqual(min);
      for (const layer of definition.canopy) {
        expect(layer.radius).toBeLessThanOrEqual(TREE_CHUNK_EDGE_MARGIN);
        // The lowest layer of the shortest tree still floats above its base
        expect(min - 1 + layer.dy).toBeGreaterThan(0);
      }
      expect(getBlockTypeDefinition(definition.trunk_block).solid).toBe(true);
      if (definition.canopy_block) {
        expect(getBlockTypeDefinition(definition.canopy_block).solid).toBe(false);
      } else {
        expect(definition.canopy).toHaveLength(0);
      }
    }
  });

  it("builds an oak exactly as before: a trunk under two 3x3 layers and a cap", () => {
    const blocks = treeBlocks({
      kind: "oak",
      trunk_x: 10,
      trunk_z: -4,
      base_y: 0,
      trunk_height: 3,
    });
    const logs = blocks.filter((b) => b.block_type === "WOOD_LOG");
    const leaves = blocks.filter((b) => b.block_type === "LEAVES");
    expect(logs.map((b) => b.position)).toEqual([
      [10, 0, -4],
      [10, 1, -4],
      [10, 2, -4],
    ]);
    // 3x3 at y=2 (minus the trunk) + 3x3 at y=3 + cap at y=4
    expect(leaves).toHaveLength(8 + 9 + 1);
    expect(leaves.some((b) => b.position[1] === 4)).toBe(true);
    expect(blocks).toHaveLength(3 + 18);
  });

  it("gives every tree kind its own log", () => {
    const trunks = TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind].trunk_block);
    expect(new Set(trunks).size).toBe(trunks.length);
    expect(TREE_KIND_DEFINITIONS.oak.trunk_block).toBe("WOOD_LOG");
    expect(TREE_KIND_DEFINITIONS.pine.trunk_block).toBe("PINE_LOG");
    expect(TREE_KIND_DEFINITIONS.acacia.trunk_block).toBe("ACACIA_LOG");
    expect(TREE_KIND_DEFINITIONS.jungle.trunk_block).toBe("JUNGLE_LOG");
    expect(TREE_KIND_DEFINITIONS.cherry.trunk_block).toBe("CHERRY_LOG");
    expect(TREE_KIND_DEFINITIONS.dead.trunk_block).toBe("DEAD_LOG");
    expect(TREE_KIND_DEFINITIONS.dead.canopy_block).toBeNull();
  });

  it("gives every leafy tree kind its own canopy block", () => {
    const canopies = TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind].canopy_block).filter(
      (block) => block !== null,
    );
    expect(new Set(canopies).size).toBe(canopies.length);
    expect(TREE_KIND_DEFINITIONS.oak.canopy_block).toBe("LEAVES");
    expect(TREE_KIND_DEFINITIONS.pine.canopy_block).toBe("PINE_LEAVES");
    expect(TREE_KIND_DEFINITIONS.acacia.canopy_block).toBe("ACACIA_LEAVES");
    expect(TREE_KIND_DEFINITIONS.jungle.canopy_block).toBe("JUNGLE_LEAVES");
    expect(TREE_KIND_DEFINITIONS.cherry.canopy_block).toBe("CHERRY_LEAVES");
  });

  it("builds a cactus as a bare column", () => {
    const blocks = treeBlocks({
      kind: "cactus",
      trunk_x: 0,
      trunk_z: 0,
      base_y: 5,
      trunk_height: 3,
    });
    expect(blocks.map((b) => [b.block_type, b.position[1]])).toEqual([
      ["CACTUS", 5],
      ["CACTUS", 6],
      ["CACTUS", 7],
    ]);
  });

  it("never fills a cell twice, whatever the shape", () => {
    for (const kind of TREE_KINDS) {
      const blocks = treeBlocks({
        kind,
        trunk_x: 3,
        trunk_z: 3,
        base_y: 0,
        trunk_height: TREE_KIND_DEFINITIONS[kind].trunk_height[1],
      });
      const cells = new Set(blocks.map((b) => b.position.join(",")));
      expect(cells.size).toBe(blocks.length);
    }
  });

  it("rolls tree counts by chance, then spreads the roll over the count range", () => {
    expect(treeCountForRoll(null, 0)).toBe(0);
    const plains = { kind: "oak", chance: 0.2, count: [1, 1] } as const;
    expect(treeCountForRoll(plains, 0.1)).toBe(1);
    expect(treeCountForRoll(plains, 0.2)).toBe(0);
    expect(treeCountForRoll(plains, 0.9)).toBe(0);
    const forest = { kind: "oak", chance: 1, count: [1, 2] } as const;
    expect(treeCountForRoll(forest, 0)).toBe(1);
    expect(treeCountForRoll(forest, 0.49)).toBe(1);
    expect(treeCountForRoll(forest, 0.5)).toBe(2);
    expect(treeCountForRoll(forest, 0.999)).toBe(2);
    const taiga = { kind: "pine", chance: 1, count: [1, 3] } as const;
    expect(treeCountForRoll(taiga, 0.999)).toBe(3);
  });
});
