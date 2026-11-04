import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockTypeDefinition,
  isOrientableBlockType,
  isSolidBlockShape,
} from "./BlockType";
import { FOUNTAIN_BLOCK_TYPES, isFountainBlockType } from "./fountain-block-types";
import { COTTAGE_DECOR_BLOCK_TYPES } from "./cottage-decor-block-types";
import { blockShapeCollisionBoxes } from "./block-collision-shapes";
import { isGroundCoverBlockType } from "./ground-cover";
import { getItemTypeDefinition, itemTypeIds } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { listRecipesMaking } from "@/Crafting";
import { WATERING_BLOCK_TYPES } from "@/Farming/farm-surroundings";

describe("the water fountain", () => {
  test("is a registered block type, appended after every earlier block (the cottagecore decorations after it)", () => {
    const end: number = BLOCK_TYPES.indexOf(COTTAGE_DECOR_BLOCK_TYPES[0]);
    expect(BLOCK_TYPES.slice(end - FOUNTAIN_BLOCK_TYPES.length, end)).toEqual([...FOUNTAIN_BLOCK_TYPES]);
    expect(isFountainBlockType("FOUNTAIN")).toBe(true);
    expect(isFountainBlockType("STILL_WATER")).toBe(false);
    expect(getBlockTypeDefinition("FOUNTAIN").block_type).toBe("FOUNTAIN");
  });

  test("is solid stone as its whole cell, the same from every side", () => {
    const definition = getBlockTypeDefinition("FOUNTAIN");
    expect(definition.shape).toBe("fountain");
    expect(definition.solid).toBe(true);
    expect(definition.material).toBe("stone");
    expect(isSolidBlockShape("fountain")).toBe(true);
    expect(blockShapeCollisionBoxes("fountain", "south")).toBeNull();
    expect(isOrientableBlockType("FOUNTAIN")).toBe(false);
    expect(isGroundCoverBlockType("FOUNTAIN")).toBe(false);
  });

  test("is placed by its own item, drops it back, is in the map editor's palette and is carved at a workbench", () => {
    expect(itemTypeIds).toContain("fountain");
    expect(getItemTypeDefinition("fountain").use_action).toEqual({ kind: "place_block", block_type: "FOUNTAIN" });
    expect(rollBlockDrops("FOUNTAIN", () => 0)).toEqual([{ item_type_id: "fountain", quantity: 1 }]);
    expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain("FOUNTAIN");
    expect(listRecipesMaking("fountain").map((recipe) => recipe.recipe_id)).toEqual(["fountain"]);
    expect(listRecipesMaking("fountain")[0]!.station).toBe("workbench");
  });

  test("waters the crops beside it, like still water", () => {
    expect(WATERING_BLOCK_TYPES.has("FOUNTAIN")).toBe(true);
    expect(WATERING_BLOCK_TYPES.has("STILL_WATER")).toBe(true);
  });
});
