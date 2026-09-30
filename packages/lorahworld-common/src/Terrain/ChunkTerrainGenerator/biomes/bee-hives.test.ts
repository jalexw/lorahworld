import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { BEE_HIVE_GROWTH_STAGES } from "@/Blocks/farm-block-types";
import { hashStringToSeed } from "../noise";
import { BiomesTerrainGenerator } from "./generator";
import { planTreeBeeHive, BEE_HIVE_MIN_HEIGHT } from "./bee-hives";
import { planChunkTrees } from "./trees";
import { TREE_KINDS, getTreeKindDefinition, treeBlocks, type ITreePlan } from "./tree-shapes";

const SEED = hashStringToSeed("example");
const CHUNK_SIZE = MockServerConfig.chunk_size;
/** Every biome (and so every hive-bearing tree) appears within this many chunks of spawn. */
const SCAN_RADIUS = 100;
const SCAN_STEP = 4;

function generateBlocks(chunk_x: number, chunk_y: number): WorldBlockDefinition[] {
  return BiomesTerrainGenerator.generateChunkBlocks!(
    new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: CHUNK_SIZE }),
    { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false },
  );
}

describe("wild bee hives", () => {
  test("only the flowering and broadleaf trees carry hives", () => {
    const bearing = TREE_KINDS.filter((kind) => (getTreeKindDefinition(kind).bee_hive_chance ?? 0) > 0);
    expect([...bearing].sort()).toEqual(["acacia", "aspen", "birch", "cherry", "jungle", "maple", "oak"]);
  });

  test("hives hang beside a trunk, above head height, one block per cell", () => {
    let hives = 0;
    const kinds = new Set<string>();
    for (let x = -SCAN_RADIUS; x <= SCAN_RADIUS; x += SCAN_STEP) {
      for (let y = -SCAN_RADIUS; y <= SCAN_RADIUS; y += SCAN_STEP) {
        const blocks = generateBlocks(x, y);
        const byCell = new Map<string, WorldBlockDefinition[]>();
        for (const block of blocks) {
          const key = blockCellKey(...block.position);
          byCell.set(key, [...(byCell.get(key) ?? []), block]);
        }
        for (const [, occupants] of byCell) {
          expect(occupants).toHaveLength(1); // one block per cell, hives included
        }
        const trees: ITreePlan[] = planChunkTrees(SEED, x, y, CHUNK_SIZE);
        for (const hive of blocks.filter((block) => block.block_type === "BEE_HIVE")) {
          hives += 1;
          expect(hive.growth_stage).toBeGreaterThanOrEqual(0);
          expect(hive.growth_stage).toBeLessThan(BEE_HIVE_GROWTH_STAGES);
          const [hx, hy, hz] = hive.position;
          // Beside a log of a hive-bearing tree planted in this chunk, with
          // nothing beneath it (it hangs, visible from below)
          expect(blocks.some(({ position: [bx, by, bz] }) => bx === hx && by === hy - 1 && bz === hz)).toBe(false);
          const host = trees.find((plan) => {
            if (!(getTreeKindDefinition(plan.kind).bee_hive_chance! > 0)) {
              return false;
            }
            const trunk = getTreeKindDefinition(plan.kind).trunk_block;
            return treeBlocks(plan).some(
              ({ block_type, position: [lx, ly, lz] }) =>
                block_type === trunk &&
                ly === hy &&
                Math.abs(lx - hx) + Math.abs(lz - hz) === 1,
            );
          });
          expect(host).toBeDefined();
          kinds.add(host!.kind);
          expect(hy - host!.base_y).toBeGreaterThanOrEqual(BEE_HIVE_MIN_HEIGHT);
        }
      }
    }
    expect(hives).toBeGreaterThan(20);
    // Hives turn up in more than one kind of tree
    expect(kinds.size).toBeGreaterThan(1);
  });

  test("a hive is rolled from its tree's own seed", () => {
    const oak: Omit<ITreePlan, "seed"> = {
      kind: "oak",
      variant: "oak",
      trunk_x: 5,
      trunk_z: 5,
      base_y: 0,
      trunk_height: 4,
    };
    const results = Array.from({ length: 400 }, (_, seed) =>
      planTreeBeeHive({ ...oak, seed }, () => undefined),
    );
    const carried = results.filter((hive) => hive !== null);
    // About bee_hive_chance of the oaks carry one
    const share = carried.length / results.length;
    expect(share).toBeGreaterThan(getTreeKindDefinition("oak").bee_hive_chance! - 0.06);
    expect(share).toBeLessThan(getTreeKindDefinition("oak").bee_hive_chance! + 0.06);
    // The same tree always carries the same hive
    expect(planTreeBeeHive({ ...oak, seed: 7 }, () => undefined)).toEqual(
      planTreeBeeHive({ ...oak, seed: 7 }, () => undefined),
    );
    // A hive never displaces anything but its own tree's leaves
    for (let seed = 0; seed < 400; seed++) {
      const hive = planTreeBeeHive({ ...oak, seed }, () => undefined);
      if (!hive) {
        continue;
      }
      const [hx, hy, hz] = hive.position;
      expect(
        planTreeBeeHive({ ...oak, seed }, (x, y, z) =>
          x === hx && y === hy && z === hz ? "STONE" : undefined,
        )?.position,
      ).not.toEqual(hive.position);
    }
  });
});
