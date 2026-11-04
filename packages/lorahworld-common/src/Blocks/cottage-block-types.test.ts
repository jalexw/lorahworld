import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockTypeDefinition,
  isSolidBlockShape,
} from "./BlockType";
import { COTTAGE_BLOCK_TYPES, isCottageBlockType } from "./cottage-block-types";
import { VILLAGE_BLOCK_TYPES } from "./village-block-types";
import { FOUNTAIN_BLOCK_TYPES } from "./fountain-block-types";
import { isGroundCoverBlockType } from "./ground-cover";
import { getItemTypeDefinition, itemTypeIds, type ItemTypeId } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { listRecipesMaking } from "@/Crafting";

/** The item that places each cottage block. */
const COTTAGE_BLOCK_ITEMS = {
  CHERRY_PLANKS: "cherry_planks",
  BIRCH_PLANKS: "birch_planks",
  HAY_BALE: "hay_bale",
  BOOKSHELF: "bookshelf",
  WOVEN_RUG: "woven_rug",
  FLOWER_POT: "flower_pot",
  LANTERN: "lantern",
} as const satisfies Record<(typeof COTTAGE_BLOCK_TYPES)[number], ItemTypeId>;

describe("the cottage blocks", () => {
  test("are registered block types, appended after every earlier block (the village's after them)", () => {
    for (const block_type of COTTAGE_BLOCK_TYPES) {
      expect(BLOCK_TYPES).toContain(block_type);
      expect(isCottageBlockType(block_type)).toBe(true);
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
    const end: number = BLOCK_TYPES.length - VILLAGE_BLOCK_TYPES.length - FOUNTAIN_BLOCK_TYPES.length;
    expect(BLOCK_TYPES.slice(end - COTTAGE_BLOCK_TYPES.length, end)).toEqual([...COTTAGE_BLOCK_TYPES]);
    expect(isCottageBlockType("OAK_PLANKS")).toBe(false);
  });

  test("the planks, the hay bale and the bookshelf are solid cubes; the rug, pot and lantern are decorations", () => {
    for (const block_type of ["CHERRY_PLANKS", "BIRCH_PLANKS", "HAY_BALE", "BOOKSHELF"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.shape).toBe("cube");
      expect(definition.solid).toBe(true);
    }
    expect(getBlockTypeDefinition("WOVEN_RUG").shape).toBe("carpet");
    expect(getBlockTypeDefinition("FLOWER_POT").shape).toBe("flower_pot");
    expect(getBlockTypeDefinition("LANTERN").shape).toBe("lantern");
    for (const block_type of ["WOVEN_RUG", "FLOWER_POT", "LANTERN"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.solid).toBe(false);
      expect(isSolidBlockShape(definition.shape)).toBe(false);
      // Set down on smooth ground, they sit on it
      expect(isGroundCoverBlockType(block_type)).toBe(true);
    }
  });

  test("each is placed by its own item, drops it back, and is in the map editor's palette", () => {
    for (const block_type of COTTAGE_BLOCK_TYPES) {
      const item_type_id = COTTAGE_BLOCK_ITEMS[block_type];
      expect(itemTypeIds).toContain(item_type_id);
      expect(getItemTypeDefinition(item_type_id).use_action).toEqual({
        kind: "place_block",
        block_type,
      });
      expect(rollBlockDrops(block_type, () => 0)).toEqual([{ item_type_id, quantity: 1 }]);
      expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain(block_type);
    }
  });

  test("every one can be crafted", () => {
    for (const block_type of COTTAGE_BLOCK_TYPES) {
      expect(listRecipesMaking(COTTAGE_BLOCK_ITEMS[block_type]).length).toBeGreaterThan(0);
    }
  });

  test("planks come apart like oak planks; the decorations in a moment", () => {
    const oak = getBlockTypeDefinition("OAK_PLANKS");
    for (const block_type of ["CHERRY_PLANKS", "BIRCH_PLANKS"] as const) {
      expect(getBlockTypeDefinition(block_type).hardness).toBe(oak.hardness);
      expect(getBlockTypeDefinition(block_type).material).toBe("wood");
    }
    for (const block_type of ["WOVEN_RUG", "FLOWER_POT", "LANTERN"] as const) {
      expect(getBlockTypeDefinition(block_type).hardness).toBeLessThan(0.5);
    }
  });
});
