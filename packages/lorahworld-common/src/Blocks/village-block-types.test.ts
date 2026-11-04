import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockContainerCapacity,
  getBlockTypeDefinition,
  isOrientableBlockType,
  isSolidBlockShape,
} from "./BlockType";
import { BARREL_CAPACITY, VILLAGE_BLOCK_TYPES, isVillageBlockType } from "./village-block-types";
import { FOUNTAIN_BLOCK_TYPES } from "./fountain-block-types";
import { blockShapeCollisionBoxes } from "./block-collision-shapes";
import { isGroundCoverBlockType } from "./ground-cover";
import { createWorldBlock } from "./Block";
import { getItemTypeDefinition, itemTypeIds, type ItemTypeId } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { listRecipesMaking } from "@/Crafting";

/** The item that places each village block. */
const VILLAGE_BLOCK_ITEMS = {
  PINE_PLANKS: "pine_planks",
  OAK_STAIRS: "oak_stairs",
  THATCH: "thatch",
  THATCH_STAIRS: "thatch_stairs",
  CLAY_BRICKS: "clay_bricks",
  PLASTER: "plaster",
  TIMBER_FRAME: "timber_frame",
  GLASS_WINDOW: "glass_window",
  BARREL: "barrel",
  OAK_TABLE: "oak_table",
  OAK_CHAIR: "oak_chair",
} as const satisfies Record<(typeof VILLAGE_BLOCK_TYPES)[number], ItemTypeId>;

describe("the village blocks", () => {
  test("are registered block types, appended after every earlier block (the fountain after them)", () => {
    for (const block_type of VILLAGE_BLOCK_TYPES) {
      expect(BLOCK_TYPES).toContain(block_type);
      expect(isVillageBlockType(block_type)).toBe(true);
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
    const end: number = BLOCK_TYPES.length - FOUNTAIN_BLOCK_TYPES.length;
    expect(BLOCK_TYPES.slice(end - VILLAGE_BLOCK_TYPES.length, end)).toEqual([...VILLAGE_BLOCK_TYPES]);
    expect(isVillageBlockType("OAK_PLANKS")).toBe(false);
  });

  test("the walls, the planks, the thatch and the barrel are solid cubes", () => {
    for (const block_type of [
      "PINE_PLANKS",
      "THATCH",
      "CLAY_BRICKS",
      "PLASTER",
      "TIMBER_FRAME",
      "BARREL",
    ] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.shape).toBe("cube");
      expect(definition.solid).toBe(true);
    }
  });

  test("the oak and thatch stairs climb like the stone ones, turned to whoever set them down", () => {
    const stone = getBlockTypeDefinition("STONE_STAIRS");
    for (const block_type of ["OAK_STAIRS", "THATCH_STAIRS"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.shape).toBe(stone.shape);
      expect(definition.solid).toBe(true);
      expect(isOrientableBlockType(block_type)).toBe(true);
    }
    expect(getBlockTypeDefinition("THATCH_STAIRS").material).toBe(
      getBlockTypeDefinition("THATCH").material,
    );
  });

  test("a glass window is solid as its whole cell, and faces its placer", () => {
    const definition = getBlockTypeDefinition("GLASS_WINDOW");
    expect(definition.shape).toBe("window");
    expect(definition.solid).toBe(true);
    expect(isSolidBlockShape("window")).toBe(true);
    expect(blockShapeCollisionBoxes("window", "north")).toBeNull();
    expect(isOrientableBlockType("GLASS_WINDOW")).toBe(true);
  });

  test("a barrel holds one row of items, like half a chest", () => {
    expect(getBlockContainerCapacity("BARREL")).toBe(BARREL_CAPACITY);
    expect(BARREL_CAPACITY).toBeLessThan(getBlockContainerCapacity("CHEST")!);
    const barrel = createWorldBlock("BARREL", [0, 0, 0]);
    expect(barrel.contents).toHaveLength(BARREL_CAPACITY);
  });

  test("the table and the chair are furniture you walk past, sitting on smooth ground; the chair faces its placer", () => {
    for (const block_type of ["OAK_TABLE", "OAK_CHAIR"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.solid).toBe(false);
      expect(isSolidBlockShape(definition.shape)).toBe(false);
      expect(isGroundCoverBlockType(block_type)).toBe(true);
    }
    expect(isOrientableBlockType("OAK_CHAIR")).toBe(true);
    expect(isOrientableBlockType("OAK_TABLE")).toBe(false);
  });

  test("each is placed by its own item, drops it back, is in the map editor's palette and can be crafted", () => {
    for (const block_type of VILLAGE_BLOCK_TYPES) {
      const item_type_id = VILLAGE_BLOCK_ITEMS[block_type];
      expect(itemTypeIds).toContain(item_type_id);
      expect(getItemTypeDefinition(item_type_id).use_action).toEqual({
        kind: "place_block",
        block_type,
      });
      expect(rollBlockDrops(block_type, () => 0)).toEqual([{ item_type_id, quantity: 1 }]);
      expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain(block_type);
      expect(listRecipesMaking(item_type_id).length).toBeGreaterThan(0);
    }
  });
});
