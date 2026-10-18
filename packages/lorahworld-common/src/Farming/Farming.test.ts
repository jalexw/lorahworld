import { describe, expect, test } from "bun:test";
import { BLOCK_TYPES, getBlockGrowthStageCount, getBlockTypeDefinition } from "@/Blocks/BlockType";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getItemTypeDefinition, listItemTypeDefinitions } from "@/Inventory/item-type-registry";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import {
  FARM_BLOCK_DEFINITIONS,
  getFarmBlockDefinition,
  getFarmBlockLastStage,
  getFarmBlockStageName,
  isFarmBlockHarvestable,
  isSoilBlockType,
  listCropsSownOn,
  listFarmBlockDefinitions,
} from "./farm-registry";
import { GROWING_FARM_BLOCK_TYPES } from "./FarmBlockDefinition";
import {
  getFarmGrowthMultiplier,
  getFarmStageGrowthTicks,
  getMaxFarmGrowthMultiplier,
  stepFarmGrowth,
  type IFarmGrowthSurroundings,
} from "./farm-growth";
import {
  BEE_HIVE_BONUS_PER_FLOWER,
  BEE_HIVE_MAX_FLOWER_BONUS,
} from "./farm-blocks/bee-hive";
import { WHEAT_RAIN_BONUS, WHEAT_WATER_BONUS } from "./farm-blocks/wheat";
import { checkTillCell, isClearedByTilling, type ITillingLookups } from "./tilling";
import { blockTypeLookupOf, findBlocksNearCell } from "./farm-surroundings";
import { NEUTRAL_HARVEST_MODIFIERS, resolveHarvestModifiers } from "./harvest-modifiers";
import { rollFarmHarvest, scaleHarvestQuantity } from "./harvest-yield";

function blocksAt(...blocks: WorldBlockDefinition[]): Record<string, WorldBlockDefinition> {
  return Object.fromEntries(blocks.map((block) => [block.position.join(","), block]));
}

function surroundings(overrides: Partial<IFarmGrowthSurroundings> = {}): IFarmGrowthSurroundings {
  return {
    countBlocksNear: () => 0,
    isWaterNear: () => false,
    weather: "clear",
    ...overrides,
  };
}

describe("the farming registry", () => {
  test("every growing block type has a farming definition matching its stages", () => {
    for (const block_type of BLOCK_TYPES) {
      const stages = getBlockGrowthStageCount(block_type);
      const definition = getFarmBlockDefinition(block_type);
      if (stages === null) {
        expect(definition).toBeNull();
        continue;
      }
      expect(definition).not.toBeNull();
      expect(definition!.stage_names).toHaveLength(stages);
      expect(definition!.stage_growth_seconds).toBeGreaterThan(0);
      expect(definition!.harvest.resets_to_stage).toBeLessThan(getFarmBlockLastStage(definition!));
      expect(definition!.harvest.drops.length).toBeGreaterThan(0);
      expect(definition!.harvest.experience).toBeGreaterThan(0);
      // Growing blocks are decorations you pass through
      expect(getBlockTypeDefinition(block_type).solid).toBe(false);
    }
    expect(listFarmBlockDefinitions().map((d) => d.block_type)).toEqual([...GROWING_FARM_BLOCK_TYPES]);
  });

  test("every crop is sown on a soil block by some seed item", () => {
    for (const definition of listFarmBlockDefinitions()) {
      if (definition.kind !== "crop") {
        expect(definition.soil_block).toBeUndefined();
        continue;
      }
      expect(definition.soil_block).toBeDefined();
      expect(isSoilBlockType(definition.soil_block!)).toBe(true);
      const seeds = listItemTypeDefinitions().filter(
        (item) => item.use_action?.kind === "plant" && item.use_action.block_type === definition.block_type,
      );
      expect(seeds.length).toBeGreaterThan(0);
    }
    expect(listCropsSownOn("TILLED_SOIL").map((d) => d.block_type)).toEqual(["WHEAT"]);
  });

  test("a hive is harvestable only when full, wheat only when ripe", () => {
    expect(isFarmBlockHarvestable(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 3 }))).toBe(false);
    expect(isFarmBlockHarvestable(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 4 }))).toBe(true);
    expect(isFarmBlockHarvestable(createWorldBlock("WHEAT", [0, 0, 0]))).toBe(false);
    expect(isFarmBlockHarvestable(createWorldBlock("WHEAT", [0, 0, 0], { growth_stage: 4 }))).toBe(true);
    expect(isFarmBlockHarvestable(createWorldBlock("DIRT", [0, 0, 0]))).toBe(false);
    expect(getFarmBlockStageName(FARM_BLOCK_DEFINITIONS.BEE_HIVE, 4)).toBe("Full of honey");
    expect(getFarmBlockStageName(FARM_BLOCK_DEFINITIONS.WHEAT, 99)).toBe("Ripe");
  });

  test("a growing block always carries its stage; other blocks never do", () => {
    expect(createWorldBlock("WHEAT", [0, 0, 0]).growth_stage).toBe(0);
    expect(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 99 }).growth_stage).toBe(4);
    expect(createWorldBlock("DIRT", [0, 0, 0]).growth_stage).toBeUndefined();
    expect(() => createWorldBlock("DIRT", [0, 0, 0], { growth_stage: 1 })).toThrow();
  });
});

describe("growth", () => {
  const hive = FARM_BLOCK_DEFINITIONS.BEE_HIVE;
  const wheat = FARM_BLOCK_DEFINITIONS.WHEAT;
  const cell: BlockCellPosition = [0, 0, 0];

  test("flowers speed a hive up, capped", () => {
    expect(getFarmGrowthMultiplier(hive, cell, surroundings())).toBe(1);
    expect(
      getFarmGrowthMultiplier(hive, cell, surroundings({ countBlocksNear: () => 4 })),
    ).toBeCloseTo(1 + 4 * BEE_HIVE_BONUS_PER_FLOWER);
    expect(
      getFarmGrowthMultiplier(hive, cell, surroundings({ countBlocksNear: () => 500 })),
    ).toBeCloseTo(1 + BEE_HIVE_MAX_FLOWER_BONUS);
    expect(getMaxFarmGrowthMultiplier(hive)).toBeCloseTo(1 + BEE_HIVE_MAX_FLOWER_BONUS);
  });

  test("water and rain speed wheat up, and stack", () => {
    expect(getFarmGrowthMultiplier(wheat, cell, surroundings())).toBe(1);
    expect(
      getFarmGrowthMultiplier(wheat, cell, surroundings({ isWaterNear: () => true })),
    ).toBeCloseTo(1 + WHEAT_WATER_BONUS);
    expect(
      getFarmGrowthMultiplier(wheat, cell, surroundings({ weather: "rain" })),
    ).toBeCloseTo(1 + WHEAT_RAIN_BONUS);
    expect(
      getFarmGrowthMultiplier(
        wheat,
        cell,
        surroundings({ weather: "rain", isWaterNear: () => true }),
      ),
    ).toBeCloseTo(1 + WHEAT_WATER_BONUS + WHEAT_RAIN_BONUS);
    // Flowers do nothing for wheat
    expect(
      getFarmGrowthMultiplier(wheat, cell, surroundings({ countBlocksNear: () => 50 })),
    ).toBe(1);
  });

  test("a stage's worth of banked ticks advances one stage, then banking restarts", () => {
    const stage_ticks = getFarmStageGrowthTicks(wheat, 40);
    expect(stage_ticks).toBe(wheat.stage_growth_seconds * 40);
    const opts = { last_stage: 4, stage_ticks, elapsed_ticks: 40, multiplier: 1 };
    expect(stepFarmGrowth(0, 0, opts)).toEqual({ stage: 0, progress_ticks: 40, advanced: false });
    expect(stepFarmGrowth(0, stage_ticks - 40, opts)).toEqual({
      stage: 1,
      progress_ticks: 0,
      advanced: true,
    });
    // Twice the pace banks twice as much
    expect(stepFarmGrowth(1, 0, { ...opts, multiplier: 2 }).progress_ticks).toBe(80);
    // Never past the last stage, and never more than a stage at once
    expect(stepFarmGrowth(4, 123, opts)).toEqual({ stage: 4, progress_ticks: 0, advanced: false });
    expect(stepFarmGrowth(2, 0, { ...opts, elapsed_ticks: stage_ticks * 10 }).stage).toBe(3);
  });
});

describe("tilling", () => {
  const grass = { terrain_type: "GRASS" as const, height: 0, rest_cell_y: 0 as number | null };
  function lookups(
    blocks: Record<string, WorldBlockDefinition>,
    surface: ITillingLookups["terrainSurfaceAt"] = () => grass,
  ): ITillingLookups {
    return { blockTypeAt: blockTypeLookupOf(blocks), terrainSurfaceAt: surface };
  }

  test("a hoe tills an empty cell on level grass, clearing a tuft of grass", () => {
    expect(checkTillCell([0, 0, 0], lookups({}))).toEqual({ ok: true, clears: null });
    expect(
      checkTillCell([0, 0, 0], lookups(blocksAt(createWorldBlock("TALL_GRASS", [0, 0, 0])))),
    ).toEqual({ ok: true, clears: "TALL_GRASS" });
    expect(isClearedByTilling("ROSE")).toBe(true);
    expect(isClearedByTilling("TILLED_SOIL")).toBe(false);
    expect(isClearedByTilling("STONE")).toBe(false);
  });

  test("a hoe refuses sand, slopes, occupied cells and cells off the ground", () => {
    expect(
      checkTillCell([0, 0, 0], lookups({}, () => ({ ...grass, terrain_type: "SAND" }))),
    ).toEqual({ ok: false, reason: "not_tillable_ground" });
    expect(checkTillCell([0, 0, 0], lookups({}, () => ({ ...grass, rest_cell_y: null })))).toEqual({
      ok: false,
      reason: "not_tillable_ground",
    });
    expect(checkTillCell([0, 1, 0], lookups({}))).toEqual({
      ok: false,
      reason: "not_tillable_ground",
    });
    expect(checkTillCell([0, 0, 0], lookups({}, () => null)).ok).toBe(false);
    expect(
      checkTillCell([0, 0, 0], lookups(blocksAt(createWorldBlock("STONE", [0, 0, 0])))),
    ).toEqual({ ok: false, reason: "occupied" });
    expect(
      checkTillCell([0, 0, 0], lookups(blocksAt(createWorldBlock("TILLED_SOIL", [0, 0, 0])))),
    ).toEqual({ ok: false, reason: "occupied" });
  });

  test("a hoe tills the top of a dirt block, but not of stone", () => {
    expect(
      checkTillCell([0, 3, 0], lookups(blocksAt(createWorldBlock("DIRT", [0, 2, 0])), () => null)),
    ).toEqual({ ok: true, clears: null });
    expect(
      checkTillCell([0, 3, 0], lookups(blocksAt(createWorldBlock("STONE", [0, 2, 0])))),
    ).toEqual({ ok: false, reason: "not_tillable_block" });
  });
});

describe("surroundings", () => {
  test("finds the flowers in reach of a cell, not the ones beyond", () => {
    const lookup = blockTypeLookupOf(
      blocksAt(
        createWorldBlock("ROSE", [2, 0, 0]),
        createWorldBlock("DAISY", [-5, 3, 5]),
        createWorldBlock("DAISY", [6, 0, 0]),
        createWorldBlock("DAISY", [0, 4, 0]),
        createWorldBlock("DIRT", [1, 0, 0]),
      ),
    );
    const found = findBlocksNearCell(lookup, [0, 0, 0], new Set(["ROSE", "DAISY"] as const), 5, 3);
    expect(found).toHaveLength(2);
  });
});

describe("harvests", () => {
  const hive = FARM_BLOCK_DEFINITIONS.BEE_HIVE;
  const wheat = FARM_BLOCK_DEFINITIONS.WHEAT;

  test("a neutral harvest rolls the definition's table", () => {
    const fewest = rollFarmHarvest(wheat, NEUTRAL_HARVEST_MODIFIERS, () => 0);
    expect(fewest).toEqual({
      drops: [
        { item_type_id: "wheat", quantity: 1 },
        { item_type_id: "wheat_seeds", quantity: 1 },
      ],
      doubled: false,
    });
    const honey = rollFarmHarvest(hive, NEUTRAL_HARVEST_MODIFIERS, () => 0.999);
    expect(honey.drops).toEqual([{ item_type_id: "honey", quantity: 2 }]);
  });

  test("botany skills scale each kind of yield and can double the produce", () => {
    const modifiers = resolveHarvestModifiers({
      botany: {
        experience: 0,
        ranks: { beekeeper: 3, apiarist: 2, green_thumb: 3, seed_saver: 2, bountiful_harvest: 2, harvest_moon: 1 },
      },
    });
    expect(modifiers.yield_multipliers.honey).toBeCloseTo(2.25);
    expect(modifiers.yield_multipliers.crop).toBeCloseTo(1.6);
    expect(modifiers.yield_multipliers.seeds).toBeCloseTo(2);
    expect(modifiers.double_harvest_chance).toBeCloseTo(0.35);
    // Roll 0 everywhere: doubled, the lowest quantity, every fraction rounds up
    const harvest = rollFarmHarvest(hive, modifiers, () => 0);
    expect(harvest.doubled).toBe(true);
    // 1 honey × 2.25 = 2.25 → 3 (the fraction wins at roll 0), doubled → 6
    expect(harvest.drops).toEqual([{ item_type_id: "honey", quantity: 6 }]);
    // Seeds are never doubled
    const crop = rollFarmHarvest(wheat, modifiers, () => 0);
    expect(crop.drops.find((drop) => drop.item_type_id === "wheat_seeds")!.quantity).toBe(2);
  });

  test("stochastic rounding keeps the whole part and rolls the fraction", () => {
    expect(scaleHarvestQuantity(2, 1, () => 0)).toBe(2);
    expect(scaleHarvestQuantity(1, 1.2, () => 0.1)).toBe(2);
    expect(scaleHarvestQuantity(1, 1.2, () => 0.5)).toBe(1);
    expect(scaleHarvestQuantity(3, 0, () => 0)).toBe(0);
  });

  test("the farming items are wired to their blocks", () => {
    expect(getItemTypeDefinition("wheat_seeds").use_action).toEqual({ kind: "plant", block_type: "WHEAT" });
    expect(getItemTypeDefinition("bee_hive").use_action).toEqual({ kind: "place_block", block_type: "BEE_HIVE" });
    expect(getItemTypeDefinition("hoe").use_action).toEqual({ kind: "till" });
    expect(getItemTypeDefinition("honey").use_action?.kind).toBe("consume");
  });
});
