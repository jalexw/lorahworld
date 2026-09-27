import { describe, it, expect } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { DefaultChunkSize } from "@/LorahworldServerConfig/DefaultChunkSize";
import {
  TREE_KIND_DEFINITIONS,
  TREE_KINDS,
  TREE_MAX_REACH,
  listTreeVariants,
  treeBlocks,
  treeCells,
  treeCountForRoll,
  treeKindTrunkHeightRange,
  treeShapeReach,
  treeVariantReach,
  type ITreeCell,
  type ITreePlan,
  type TreeKind,
} from "./index";

const SEEDS = Array.from({ length: 40 }, (_, i) => (i * 0x9e3779b1) >>> 0);

function plan(
  kind: TreeKind,
  variant: string,
  trunk_height: number,
  seed = 0,
): ITreePlan {
  return { kind, variant, trunk_x: 0, trunk_z: 0, base_y: 0, trunk_height, seed };
}

/** Every tree each variant can grow at its extreme heights, over many seeds. */
function sampleTrees(): { kind: TreeKind; variant: string; cells: ITreeCell[]; top: number }[] {
  return listTreeVariants().flatMap(({ kind, variant }) =>
    variant.trunk_height.flatMap((height) =>
      SEEDS.map((seed) => ({
        kind,
        variant: variant.id,
        cells: treeCells(plan(kind, variant.id, height, seed)),
        top: height - 1,
      })),
    ),
  );
}

describe("tree variants", () => {
  it("gives every variant a unique id, a weight, a trunk and a reach that fits in a chunk", () => {
    const ids = listTreeVariants().map(({ variant }) => variant.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Even the widest tree leaves its trunk room to stand on the default chunk
    expect(TREE_MAX_REACH * 2 + 1).toBeLessThan(DefaultChunkSize);
    for (const kind of TREE_KINDS) {
      const definition = TREE_KIND_DEFINITIONS[kind];
      expect(definition.kind).toBe(kind);
      expect(definition.variants.length).toBeGreaterThanOrEqual(2);
      for (const variant of definition.variants) {
        expect(variant.weight).toBeGreaterThan(0);
        const [min, max] = variant.trunk_height;
        expect(min).toBeGreaterThanOrEqual(1);
        expect(max).toBeGreaterThanOrEqual(min);
        expect(treeShapeReach(variant.shape)).toBeLessThanOrEqual(TREE_MAX_REACH);
      }
      expect(getBlockTypeDefinition(definition.trunk_block).solid).toBe(true);
      if (definition.canopy_block) {
        expect(getBlockTypeDefinition(definition.canopy_block).solid).toBe(false);
      }
    }
  });

  it("keeps every tree inside its reach, its leaves off the ground and its trunk whole", () => {
    for (const { kind, variant, cells, top } of sampleTrees()) {
      const reach = treeVariantReach(
        TREE_KIND_DEFINITIONS[kind].variants.find((v) => v.id === variant)!,
      );
      const keys = new Set(cells.map(({ dx, dy, dz }) => `${dx},${dy},${dz}`));
      expect(keys.size).toBe(cells.length); // never a cell twice
      for (const { dx, dy, dz, part } of cells) {
        expect(Math.abs(dx)).toBeLessThanOrEqual(reach);
        expect(Math.abs(dz)).toBeLessThanOrEqual(reach);
        expect(dy).toBeGreaterThanOrEqual(part === "canopy" ? 1 : 0);
      }
      for (let dy = 0; dy <= top; dy++) {
        const trunk = cells.find((c) => c.dx === 0 && c.dz === 0 && c.dy === dy);
        expect(trunk?.part).toBe("trunk");
      }
      const leaves = cells.filter((c) => c.part === "canopy").length;
      if (TREE_KIND_DEFINITIONS[kind].canopy_block) {
        expect(leaves).toBeGreaterThan(0);
      } else {
        expect(leaves).toBe(0);
      }
    }
  });

  it("stands all its wood in grounded columns, so collision never walls off open air", () => {
    // The physics is a heightfield (a column's ground is its highest solid
    // block), so wood floating over a gap a body could walk through would
    // be an invisible wall. Every wood column must be solid from its second
    // cell up; a one-cell gap under a cactus arm is too low to pass anyway.
    for (const { cells } of sampleTrees()) {
      const columns = new Map<string, Set<number>>();
      for (const { dx, dy, dz, part } of cells) {
        if (part !== "trunk") continue;
        const key = `${dx},${dz}`;
        const column = columns.get(key) ?? new Set<number>();
        column.add(dy);
        columns.set(key, column);
      }
      for (const column of columns.values()) {
        const top = Math.max(...column);
        for (let dy = 1; dy <= top; dy++) {
          expect(column.has(dy)).toBe(true);
        }
      }
    }
  });

  it("grows the procedural variants differently from seed to seed, and identically for one seed", () => {
    for (const { kind, variant } of listTreeVariants()) {
      const height = variant.trunk_height[1];
      const shapes = new Set(
        SEEDS.map((seed) => JSON.stringify(treeCells(plan(kind, variant.id, height, seed)))),
      );
      if (variant.shape.form === "layered") {
        expect(shapes.size).toBe(1); // the classic shapes are fixed
      } else {
        expect(shapes.size).toBeGreaterThan(1);
      }
      const once = treeBlocks(plan(kind, variant.id, height, 1234));
      expect(treeBlocks(plan(kind, variant.id, height, 1234))).toEqual(once);
    }
  });

  it("builds the classic oak exactly as before: a trunk under two 3x3 layers and a cap", () => {
    const blocks = treeBlocks({ ...plan("oak", "oak", 3, 99), trunk_x: 10, trunk_z: -4 });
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

  it("builds a plain cactus as a bare column", () => {
    const blocks = treeBlocks({ ...plan("cactus", "cactus", 3), base_y: 5 });
    expect(blocks.map((b) => [b.block_type, b.position[1]])).toEqual([
      ["CACTUS", 5],
      ["CACTUS", 6],
      ["CACTUS", 7],
    ]);
  });

  it("raises a jungle giant on a 2x2 trunk, taller than any classic jungle tree", () => {
    const [, classic_max] = TREE_KIND_DEFINITIONS.jungle.variants.find(
      (v) => v.id === "jungle",
    )!.trunk_height;
    const [giant_min] = TREE_KIND_DEFINITIONS.jungle.variants.find(
      (v) => v.id === "jungle_giant",
    )!.trunk_height;
    expect(giant_min).toBeGreaterThan(classic_max);
    const cells = treeCells(plan("jungle", "jungle_giant", giant_min, 7));
    for (let dy = 0; dy < giant_min; dy++) {
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
        expect(
          cells.some((c) => c.part === "trunk" && c.dx === dx && c.dz === dz && c.dy === dy),
        ).toBe(true);
      }
    }
  });

  it("splits a forked tree into several stems and gives a saguaro its arms", () => {
    const stemCount = (cells: ITreeCell[]): number =>
      new Set(cells.filter((c) => c.part === "trunk" && c.dy === 1).map((c) => `${c.dx},${c.dz}`))
        .size;
    for (const seed of SEEDS) {
      expect(stemCount(treeCells(plan("acacia", "forked_acacia", 6, seed)))).toBeGreaterThanOrEqual(2);
      const saguaro = treeCells(plan("cactus", "saguaro", 5, seed));
      expect(stemCount(saguaro)).toBeGreaterThanOrEqual(2);
      // Arms never outgrow the column
      for (const cell of saguaro) {
        expect(cell.dy).toBeLessThanOrEqual(4);
      }
    }
  });

  it("gives every tree kind its own log and every leafy kind its own canopy", () => {
    const trunks = TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind].trunk_block);
    expect(new Set(trunks).size).toBe(trunks.length);
    expect(TREE_KIND_DEFINITIONS.oak.trunk_block).toBe("WOOD_LOG");
    expect(TREE_KIND_DEFINITIONS.birch.trunk_block).toBe("BIRCH_LOG");
    expect(TREE_KIND_DEFINITIONS.dead.canopy_block).toBeNull();
    const canopies = TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind].canopy_block).filter(
      (block) => block !== null,
    );
    expect(new Set(canopies).size).toBe(canopies.length);
    expect(TREE_KIND_DEFINITIONS.oak.canopy_block).toBe("LEAVES");
    expect(TREE_KIND_DEFINITIONS.birch.canopy_block).toBe("BIRCH_LEAVES");
  });

  it("reports each kind's trunk heights across its variants", () => {
    expect(treeKindTrunkHeightRange("oak")).toEqual([3, 8]);
    expect(treeKindTrunkHeightRange("cactus")).toEqual([1, 5]);
  });

  it("rolls tree counts by chance, then spreads the roll over the count range", () => {
    const oak = [{ kind: "oak", weight: 1 }] as const;
    expect(treeCountForRoll(null, 0)).toBe(0);
    const plains = { kinds: oak, chance: 0.2, count: [1, 1] } as const;
    expect(treeCountForRoll(plains, 0.1)).toBe(1);
    expect(treeCountForRoll(plains, 0.2)).toBe(0);
    expect(treeCountForRoll(plains, 0.9)).toBe(0);
    const forest = { kinds: oak, chance: 1, count: [1, 2] } as const;
    expect(treeCountForRoll(forest, 0)).toBe(1);
    expect(treeCountForRoll(forest, 0.49)).toBe(1);
    expect(treeCountForRoll(forest, 0.5)).toBe(2);
    expect(treeCountForRoll(forest, 0.999)).toBe(2);
    const taiga = { kinds: oak, chance: 1, count: [1, 3] } as const;
    expect(treeCountForRoll(taiga, 0.999)).toBe(3);
  });
});
