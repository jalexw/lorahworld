import { describe, expect, test } from "bun:test";
import {
  BLOCK_MATERIALS,
  BLOCK_TYPES,
  getBlockTypeDefinition,
  isValidBlockMaterial,
} from "@/Blocks/BlockType";
import { FLOWER_BLOCK_TYPES } from "@/Blocks/flower-block-types";
import { itemTypeIds } from "./ItemTypeId";
import { getItemTypeDefinition, STONE_AXE_MINING_SPEED } from "./item-type-registry";
import {
  getBlockBreakSeconds,
  getBlockBreakTicks,
  getMiningSpeedMultiplier,
} from "./block-breaking";

describe("block hardness registry", () => {
  test("every block type has a finite, non-negative hardness and a known material", () => {
    for (const block_type of BLOCK_TYPES) {
      const definition = getBlockTypeDefinition(block_type);
      expect(Number.isFinite(definition.hardness)).toBe(true);
      expect(definition.hardness).toBeGreaterThanOrEqual(0);
      expect(isValidBlockMaterial(definition.material)).toBe(true);
    }
  });

  test("decorations you brush aside break instantly; building blocks take time", () => {
    for (const block_type of [
      "TALL_GRASS",
      "STONES",
      "BUSH",
      "BERRY_BUSH",
      ...FLOWER_BLOCK_TYPES,
    ] as const) {
      expect(getBlockBreakSeconds(block_type, null)).toBe(0);
      expect(getBlockBreakTicks(block_type, null, 40)).toBe(0);
    }
    for (const block_type of ["DIRT", "SAND", "STONE", "WOOD_LOG", "LEAVES", "PORTAL"] as const) {
      expect(getBlockBreakSeconds(block_type, null)).toBeGreaterThan(0);
      expect(getBlockBreakTicks(block_type, null, 40)).toBeGreaterThan(0);
    }
  });

  test("every mining speed an item declares names a real material with a positive multiplier", () => {
    for (const item_type_id of itemTypeIds) {
      const table = getItemTypeDefinition(item_type_id).mining_speed;
      if (!table) {
        continue;
      }
      for (const [material, multiplier] of Object.entries(table)) {
        expect(isValidBlockMaterial(material)).toBe(true);
        expect(multiplier).toBeGreaterThan(0);
      }
    }
  });
});

describe("getMiningSpeedMultiplier", () => {
  test("a bare hand and non-tools mine every material at the base rate", () => {
    for (const material of BLOCK_MATERIALS) {
      expect(getMiningSpeedMultiplier(null, material)).toBe(1);
      expect(getMiningSpeedMultiplier(undefined, material)).toBe(1);
      expect(getMiningSpeedMultiplier("tree_stick", material)).toBe(1);
      expect(getMiningSpeedMultiplier("dirt_block", material)).toBe(1);
    }
  });

  test("the stone axe speeds up wood (and foliage) but not stone or earth", () => {
    expect(getMiningSpeedMultiplier("stone_axe", "wood")).toBe(
      STONE_AXE_MINING_SPEED.wood,
    );
    expect(getMiningSpeedMultiplier("stone_axe", "foliage")).toBe(
      STONE_AXE_MINING_SPEED.foliage,
    );
    expect(getMiningSpeedMultiplier("stone_axe", "stone")).toBe(1);
    expect(getMiningSpeedMultiplier("stone_axe", "earth")).toBe(1);
  });
});

describe("getBlockBreakSeconds / getBlockBreakTicks", () => {
  test("a bare hand takes the block's hardness in seconds", () => {
    expect(getBlockBreakSeconds("WOOD_LOG", null)).toBe(
      getBlockTypeDefinition("WOOD_LOG").hardness,
    );
  });

  test("a tool divides the time by its multiplier for the block's material", () => {
    expect(getBlockBreakSeconds("WOOD_LOG", "stone_axe")).toBeCloseTo(
      getBlockTypeDefinition("WOOD_LOG").hardness / STONE_AXE_MINING_SPEED.wood,
    );
    expect(getBlockBreakSeconds("STONE", "stone_axe")).toBe(
      getBlockBreakSeconds("STONE", null),
    );
  });

  test("ticks round the seconds up at the server's tick rate", () => {
    // 0.35s at 40 ticks/s is 14 ticks exactly; a hair over rounds up
    expect(getBlockBreakTicks("LEAVES", null, 40)).toBe(14);
    expect(getBlockBreakTicks("LEAVES", null, 30)).toBe(11); // 10.5 -> 11
    expect(getBlockBreakTicks("WOOD_LOG", "stone_axe", 40)).toBe(30); // 0.75s
  });

  test("rejects a nonsense tick rate", () => {
    expect(() => getBlockBreakTicks("DIRT", null, 0)).toThrow(RangeError);
  });
});
