import { describe, expect, it } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { BEE_HIVE_FARM_BLOCK, blockTypeLookupOf } from "@lorahworld/common/Farming";
import {
  beeCountForHive,
  BEE_BASE_COUNT,
  findBeeHiveFlowers,
  flowerLookupOf,
  MAX_BEES_PER_HIVE,
  scanBeeBlocks,
  selectBeeSwarms,
} from "./bee-swarm-selection";

function blockMapOf(blocks: WorldBlockDefinition[]): Record<string, WorldBlockDefinition> {
  return Object.fromEntries(blocks.map((block) => [blockCellKey(...block.position), block]));
}

const noFlowers = (): BlockCellPosition[] => [];

describe("bee swarm selection", () => {
  it("finds the hives and the flowers, and nothing else", () => {
    const { hives, flowers } = scanBeeBlocks(
      blockMapOf([
        createWorldBlock("BEE_HIVE", [0, 3, 0]),
        createWorldBlock("WOOD_LOG", [1, 3, 0]),
        createWorldBlock("ROSE", [2, 0, 0]),
        createWorldBlock("TALL_GRASS", [3, 0, 0]),
        createWorldBlock("BEE_HIVE", [9, 4, 9]),
      ]),
    );
    expect(hives.map((hive) => hive.position.join(","))).toEqual(["0,3,0", "9,4,9"]);
    expect(flowers.map((flower) => flower.position.join(","))).toEqual(["2,0,0"]);
  });

  it("gives a hive more bees the more honey it holds", () => {
    expect(beeCountForHive(createWorldBlock("BEE_HIVE", [0, 0, 0]))).toBe(BEE_BASE_COUNT);
    expect(beeCountForHive(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 2 }))).toBe(
      BEE_BASE_COUNT + 2,
    );
    expect(beeCountForHive(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 4 }))).toBe(
      MAX_BEES_PER_HIVE,
    );
    expect(MAX_BEES_PER_HIVE).toBe(6);
  });

  it("picks the nearest hives within the view distance, nearest first, up to the limit", () => {
    const hives = [
      createWorldBlock("BEE_HIVE", [10, 0, 0]),
      createWorldBlock("BEE_HIVE", [1, 0, 0], { growth_stage: 3 }),
      createWorldBlock("BEE_HIVE", [-5, 0, 0]),
      createWorldBlock("BEE_HIVE", [60, 0, 0]),
    ];
    const swarms = selectBeeSwarms(hives, [0.5, 0.5, 0.5], noFlowers, { limit: 2 });
    expect(swarms.map((swarm) => swarm.key)).toEqual(["1,0,0", "-5,0,0"]);
    expect(swarms[0]!.bee_count).toBe(BEE_BASE_COUNT + 3);
    expect(selectBeeSwarms(hives, [0.5, 0.5, 0.5], noFlowers)).toHaveLength(3);
    expect(selectBeeSwarms(hives, [0.5, 0.5, 0.5], noFlowers, { view_distance: 4 })).toHaveLength(1);
    expect(selectBeeSwarms(hives, [0.5, 0.5, 0.5], noFlowers, { limit: 0 })).toHaveLength(0);
  });

  it("hands each hive the flowers its bees reach", () => {
    const hives = [createWorldBlock("BEE_HIVE", [0, 3, 0])];
    const swarms = selectBeeSwarms(hives, [0, 0, 0], (hive) => [[hive[0] + 1, 0, 0]]);
    expect(swarms[0]!.flowers).toEqual([[1, 0, 0]]);
  });

  it("reaches the flowers the server counts when it fills the hive", () => {
    const [boost] = BEE_HIVE_FARM_BLOCK.boosts;
    expect(boost).toMatchObject({ kind: "nearby_blocks" });
    const { radius, vertical_radius } = boost as { radius: number; vertical_radius: number };
    const hive: BlockCellPosition = [0, 4, 0];
    const blockTypeAt = blockTypeLookupOf(
      blockMapOf([
        createWorldBlock("BEE_HIVE", hive),
        createWorldBlock("ROSE", [radius, 4 - vertical_radius, -radius]),
        createWorldBlock("DAISY", [1, 1, 2]),
        createWorldBlock("TALL_GRASS", [1, 1, 1]),
        createWorldBlock("WOOD_LOG", [0, 3, 0]),
        createWorldBlock("TULIP", [radius + 1, 1, 0]),
        createWorldBlock("POPPY", [0, 4 - vertical_radius - 1, 0]),
      ]),
    );
    const flowers = findBeeHiveFlowers(blockTypeAt, hive);
    expect(flowers).toHaveLength(2);
    expect(flowers).toContainEqual([radius, 4 - vertical_radius, -radius]);
    expect(flowers).toContainEqual([1, 1, 2]);
  });

  it("finds the same flowers through the flower-only lookup as through the whole record", () => {
    let seed = 12345;
    const next = (n: number): number => {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      return (seed >>> 8) % n;
    };
    const kinds = ["ROSE", "TULIP", "DAISY", "TALL_GRASS", "DIRT", "LEAVES"] as const;
    const map = blockMapOf([]);
    for (let i = 0; i < 600; i++) {
      const block = createWorldBlock(kinds[next(kinds.length)]!, [next(24) - 12, next(10), next(24) - 12]);
      map[blockCellKey(...block.position)] = block;
    }
    const whole = blockTypeLookupOf(map);
    const flowerAt = flowerLookupOf(scanBeeBlocks(map).flowers);
    for (const hive of [[0, 4, 0], [5, 2, -3], [-9, 7, 9]] as BlockCellPosition[]) {
      const expected = findBeeHiveFlowers(whole, hive);
      expect(expected.length).toBeGreaterThan(0);
      expect(findBeeHiveFlowers(flowerAt, hive)).toEqual(expected);
    }
  });
});
