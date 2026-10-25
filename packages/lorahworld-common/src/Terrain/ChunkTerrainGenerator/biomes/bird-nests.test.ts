import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { hashStringToSeed } from "../noise";
import { BiomesTerrainGenerator } from "./generator";
import { SmoothBiomesTerrainGenerator } from "./smooth/generator";
import { planTreeBirdNest, BIRD_NEST_MIN_HEIGHT } from "./bird-nests";
import { planChunkTrees } from "./trees";
import { TREE_KINDS, getTreeKindDefinition, treeBlocks, type ITreePlan } from "./tree-shapes";

const SEED = hashStringToSeed("example");
const CHUNK_SIZE = MockServerConfig.chunk_size;
/** Every biome (and so every nest-bearing tree) appears within this many chunks of spawn. */
const SCAN_RADIUS = 100;
const SCAN_STEP = 4;

function generateBlocks(chunk_x: number, chunk_y: number): WorldBlockDefinition[] {
  return BiomesTerrainGenerator.generateChunkBlocks!(
    new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: CHUNK_SIZE }),
    { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false },
  );
}

function at(blocks: readonly WorldBlockDefinition[]): (x: number, y: number, z: number) => BlockType | undefined {
  const byCell = new Map<string, BlockType>(
    blocks.map((block) => [blockCellKey(...block.position), block.block_type]),
  );
  return (x, y, z) => byCell.get(blockCellKey(x, y, z));
}

const OAK: Omit<ITreePlan, "seed"> = {
  kind: "oak",
  variant: "oak",
  trunk_x: 5,
  trunk_z: 5,
  base_y: 0,
  trunk_height: 4,
};

describe("wild birds' nests", () => {
  test("the woodland trees and the dead trunks carry nests; cacti never do", () => {
    const bearing = TREE_KINDS.filter((kind) => (getTreeKindDefinition(kind).bird_nest_chance ?? 0) > 0);
    expect([...bearing].sort()).toEqual([
      "acacia",
      "aspen",
      "birch",
      "cherry",
      "dead",
      "jungle",
      "maple",
      "oak",
      "pine",
    ]);
  });

  test("the nest block is a non-solid twig bowl", () => {
    const nest = getBlockTypeDefinition("BIRD_NEST");
    expect(nest.solid).toBe(false);
    expect(nest.shape).toBe("nest");
    expect(nest.growth_stages).toBeUndefined();
  });

  test("nests sit on their own tree, in open air under open sky, one block per cell", () => {
    let nests = 0;
    let crow_nests = 0;
    const kinds = new Set<string>();
    for (let x = -SCAN_RADIUS; x <= SCAN_RADIUS; x += SCAN_STEP) {
      for (let y = -SCAN_RADIUS; y <= SCAN_RADIUS; y += SCAN_STEP) {
        const blocks = generateBlocks(x, y);
        const blockAt = at(blocks);
        const cells = new Set<string>();
        for (const block of blocks) {
          const key = blockCellKey(...block.position);
          expect(cells.has(key)).toBe(false); // one block per cell, nests included
          cells.add(key);
        }
        const trees: ITreePlan[] = planChunkTrees(SEED, x, y, CHUNK_SIZE);
        for (const nest of blocks.filter((block) => block.block_type === "BIRD_NEST")) {
          nests += 1;
          const [nx, ny, nz] = nest.position;
          // Open sky above it, so a bird can drop in (never under a hive)
          expect(blockAt(nx, ny + 1, nz)).toBeUndefined();
          // Resting on a leaf or the trunk of a nest-bearing tree planted here
          const support = blockAt(nx, ny - 1, nz);
          const host = trees.find((plan) => {
            const kind = getTreeKindDefinition(plan.kind);
            return (
              (kind.bird_nest_chance ?? 0) > 0 &&
              treeBlocks(plan).some(
                ({ block_type, position: [bx, by, bz] }) =>
                  bx === nx && by === ny - 1 && bz === nz && block_type === support,
              )
            );
          });
          expect(host).toBeDefined();
          kinds.add(host!.kind);
          if (host!.kind === "dead") {
            crow_nests += 1;
          }
          expect(ny - host!.base_y).toBeGreaterThanOrEqual(BIRD_NEST_MIN_HEIGHT);
          // Inside its own chunk
          expect(Math.floor(nx / CHUNK_SIZE)).toBe(x);
          expect(Math.floor(nz / CHUNK_SIZE)).toBe(y);
        }
      }
    }
    expect(nests).toBeGreaterThan(20);
    expect(kinds.size).toBeGreaterThan(2);
    expect(crow_nests).toBeGreaterThan(0);
  });

  test("a nest is rolled from its tree's own seed and never displaces anything", () => {
    const results = Array.from({ length: 400 }, (_, seed) => {
      const tree: ITreePlan = { ...OAK, seed };
      return planTreeBirdNest(tree, at(treeBlocks(tree)));
    });
    const carried = results.filter((nest) => nest !== null);
    // About bird_nest_chance of the oaks carry one (with a whole crown to sit on)
    const share = carried.length / results.length;
    const chance = getTreeKindDefinition("oak").bird_nest_chance!;
    expect(share).toBeGreaterThan(chance - 0.05);
    expect(share).toBeLessThan(chance + 0.05);
    // The same tree always carries the same nest
    const eleven: ITreePlan = { ...OAK, seed: 11 };
    expect(planTreeBirdNest(eleven, at(treeBlocks(eleven)))).toEqual(
      planTreeBirdNest(eleven, at(treeBlocks(eleven))),
    );
    for (let seed = 0; seed < 400; seed++) {
      const tree: ITreePlan = { ...OAK, seed };
      const blockAt = at(treeBlocks(tree));
      const nest = planTreeBirdNest(tree, blockAt);
      if (!nest) {
        continue;
      }
      const [nx, ny, nz] = nest.position;
      expect(blockAt(nx, ny, nz)).toBeUndefined();
      expect(blockAt(nx, ny - 1, nz)).toBeDefined();
      // Something in its cell (or over it) moves it elsewhere, or there is none
      const blocked = planTreeBirdNest(tree, (x, y, z) =>
        x === nx && y === ny && z === nz ? "BEE_HIVE" : blockAt(x, y, z),
      );
      expect(blocked?.position).not.toEqual(nest.position);
      const roofed = planTreeBirdNest(tree, (x, y, z) =>
        x === nx && y === ny + 1 && z === nz ? "BEE_HIVE" : blockAt(x, y, z),
      );
      expect(roofed?.position).not.toEqual(nest.position);
    }
  });

  test("a tree with nothing to rest a nest on carries none", () => {
    // A tree whose blocks the chunk does not hold (all taken by something
    // else) offers no bough
    for (let seed = 0; seed < 100; seed++) {
      expect(planTreeBirdNest({ ...OAK, seed }, () => undefined)).toBeNull();
    }
  });

  test("the smooth world grows nests too", () => {
    let nests = 0;
    for (let x = -40; x <= 40 && nests === 0; x += 2) {
      for (let y = -40; y <= 40; y += 2) {
        const blocks = SmoothBiomesTerrainGenerator.generateChunkBlocks!(
          new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
          { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false },
        );
        nests += blocks.filter((block) => block.block_type === "BIRD_NEST").length;
      }
    }
    expect(nests).toBeGreaterThan(0);
  });
});
