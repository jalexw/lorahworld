import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockContainerCapacity,
  getBlockTypeDefinition,
  isOrientableBlockType,
} from "./BlockType";
import { createWorldBlock } from "./Block";
import { blockShapeCollisionBoxes } from "./block-collision-shapes";
import { isLeafBlockType } from "./leaf-block-types";
import { YARD_BLOCK_TYPES, isYardBlockType } from "./yard-block-types";
import { getItemTypeDefinition, itemTypeIds, type ItemTypeId } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { getCraftingMaterialGroup, getCraftingRecipe, listRecipesMaking } from "@/Crafting";

/** The item that places each yard block. */
const YARD_BLOCK_ITEMS = {
  HEDGE: "hedge",
  CRATE: "crate",
  WOODPILE: "woodpile",
} as const satisfies Record<(typeof YARD_BLOCK_TYPES)[number], ItemTypeId>;

describe("the yard blocks", () => {
  test("are registered block types, appended after every earlier block", () => {
    for (const block_type of YARD_BLOCK_TYPES) {
      expect(isYardBlockType(block_type)).toBe(true);
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
    const start: number = BLOCK_TYPES.indexOf("BED") + 1;
    expect(BLOCK_TYPES.slice(start, start + YARD_BLOCK_TYPES.length)).toEqual([...YARD_BLOCK_TYPES]);
    expect(isYardBlockType("HAY_BALE")).toBe(false);
  });

  test("are solid cubes colliding as their whole cell, and hold nothing", () => {
    for (const block_type of YARD_BLOCK_TYPES) {
      expect(getBlockTypeDefinition(block_type)).toMatchObject({ shape: "cube", solid: true });
      expect(blockShapeCollisionBoxes("cube", "south")).toBeNull();
      expect(getBlockContainerCapacity(block_type)).toBeNull();
    }
  });

  test("a hedge breaks as quickly as a canopy's leaves, but is no canopy", () => {
    const hedge = getBlockTypeDefinition("HEDGE");
    expect(hedge.material).toBe("foliage");
    expect(hedge.hardness).toBe(getBlockTypeDefinition("LEAVES").hardness);
    expect(isLeafBlockType("HEDGE")).toBe(false);
  });

  test("only the woodpile faces a way, south unless told", () => {
    expect(YARD_BLOCK_TYPES.filter(isOrientableBlockType)).toEqual(["WOODPILE"]);
    expect(createWorldBlock("WOODPILE", [0, 0, 0], { facing: "east" }).facing).toBe("east");
    expect(createWorldBlock("WOODPILE", [0, 0, 0]).facing).toBe("south");
  });

  test("each is placed by its own item, drops just itself, is in the map editor's palette and can be made", () => {
    for (const block_type of YARD_BLOCK_TYPES) {
      const item_type_id = YARD_BLOCK_ITEMS[block_type];
      expect(itemTypeIds).toContain(item_type_id);
      expect(getItemTypeDefinition(item_type_id).use_action).toEqual({ kind: "place_block", block_type });
      expect(rollBlockDrops(block_type, () => 0)).toEqual([{ item_type_id, quantity: 1 }]);
      expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain(block_type);
      expect(listRecipesMaking(item_type_id)).toHaveLength(1);
    }
  });

  test("a hedge takes any tree's leaves, and a woodpile splits into the sticks its logs would have given", () => {
    expect(getCraftingMaterialGroup("leaves").item_type_ids).toHaveLength(8);
    const stack = getCraftingRecipe("woodpile");
    const split = getCraftingRecipe("woodpile_sticks");
    const from_logs: number = getCraftingRecipe("tree_sticks").output.quantity * stack.ingredients[0]!.quantity;
    expect(split.output.quantity * stack.output.quantity).toBe(from_logs);
  });
});
