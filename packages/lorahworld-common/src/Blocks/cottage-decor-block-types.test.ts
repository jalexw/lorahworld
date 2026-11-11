import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockContainerCapacity,
  getBlockTypeDefinition,
  isOrientableBlockType,
  isSolidBlockShape,
} from "./BlockType";
import { COTTAGE_DECOR_BLOCK_TYPES, PICNIC_BASKET_CAPACITY, isCottageDecorBlockType } from "./cottage-decor-block-types";
import { FORTRESS_BLOCK_TYPES } from "./fortress-block-types";
import { blockShapeCollisionBoxes } from "./block-collision-shapes";
import { isGroundCoverBlockType } from "./ground-cover";
import { doesFenceJoin, fenceJoinedSides } from "./fence-joins";
import { isFenceBlockType } from "./fence-block-types";
import { createWorldBlock } from "./Block";
import { getItemTypeDefinition, itemTypeIds, type ItemTypeId } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { listRecipesMaking } from "@/Crafting";

/** The item that places each cottagecore block (and the picket fence). */
const DECOR_BLOCK_ITEMS = {
  PANTRY_SHELF: "pantry_shelf",
  CROCKERY_DRESSER: "crockery_dresser",
  PATCHWORK_QUILT: "patchwork_quilt",
  PICNIC_BLANKET: "picnic_blanket",
  CANDLES: "candles",
  PICNIC_BASKET: "picnic_basket",
  TEA_TABLE: "tea_table",
  ROSE_TRELLIS: "rose_trellis",
  WHITE_PICKET_FENCE: "white_picket_fence",
} as const satisfies Record<(typeof COTTAGE_DECOR_BLOCK_TYPES)[number] | "WHITE_PICKET_FENCE", ItemTypeId>;

describe("the cottagecore decorations", () => {
  test("are registered block types, appended after every earlier block, the picket fence after them (the castle blocks after it)", () => {
    for (const block_type of COTTAGE_DECOR_BLOCK_TYPES) {
      expect(isCottageDecorBlockType(block_type)).toBe(true);
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
    const end: number = BLOCK_TYPES.indexOf(FORTRESS_BLOCK_TYPES[0]);
    expect(BLOCK_TYPES.slice(end - COTTAGE_DECOR_BLOCK_TYPES.length - 1, end)).toEqual([
      ...COTTAGE_DECOR_BLOCK_TYPES,
      "WHITE_PICKET_FENCE",
    ]);
    expect(isCottageDecorBlockType("BOOKSHELF")).toBe(false);
  });

  test("the pantry shelf and the dresser are solid cubes like the bookshelf; the quilt and the blanket lie flat like the rug", () => {
    for (const block_type of ["PANTRY_SHELF", "CROCKERY_DRESSER"] as const) {
      expect(getBlockTypeDefinition(block_type)).toMatchObject({ shape: "cube", solid: true });
    }
    for (const block_type of ["PATCHWORK_QUILT", "PICNIC_BLANKET"] as const) {
      expect(getBlockTypeDefinition(block_type)).toMatchObject({ shape: "carpet", solid: false });
      expect(isGroundCoverBlockType(block_type)).toBe(true);
    }
  });

  test("the candles, the basket, the tea table and the trellis are decorations you walk past, sitting on smooth ground", () => {
    for (const block_type of ["CANDLES", "PICNIC_BASKET", "TEA_TABLE", "ROSE_TRELLIS"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.solid).toBe(false);
      expect(isSolidBlockShape(definition.shape)).toBe(false);
      expect(isGroundCoverBlockType(block_type)).toBe(true);
    }
    expect(isOrientableBlockType("ROSE_TRELLIS")).toBe(true);
    expect(isOrientableBlockType("TEA_TABLE")).toBe(false);
  });

  test("a picnic basket holds half a row of things", () => {
    expect(getBlockContainerCapacity("PICNIC_BASKET")).toBe(PICNIC_BASKET_CAPACITY);
    expect(PICNIC_BASKET_CAPACITY).toBeLessThan(getBlockContainerCapacity("BARREL")!);
    expect(createWorldBlock("PICNIC_BASKET", [0, 0, 0]).contents).toHaveLength(PICNIC_BASKET_CAPACITY);
  });

  test("the white picket fence is a fence: solid as its cell, joining the oak fence and the walls beside it", () => {
    const definition = getBlockTypeDefinition("WHITE_PICKET_FENCE");
    expect(definition).toMatchObject({ shape: "picket_fence", solid: true });
    expect(isSolidBlockShape("picket_fence")).toBe(true);
    expect(blockShapeCollisionBoxes("picket_fence", "south")).toBeNull();
    expect(isFenceBlockType("WHITE_PICKET_FENCE")).toBe(true);
    expect(doesFenceJoin("WHITE_PICKET_FENCE")).toBe(true);
    const cells: Record<string, "WHITE_PICKET_FENCE" | "OAK_FENCE" | "STONE_BRICKS"> = {
      "0,0,0": "WHITE_PICKET_FENCE",
      "1,0,0": "OAK_FENCE",
      "0,0,1": "STONE_BRICKS",
    };
    const sides = fenceJoinedSides((x, y, z) => cells[`${x},${y},${z}`], [0, 0, 0]);
    expect([...sides].sort()).toEqual(["east", "south"]);
  });

  test("each is placed by its own item, drops it back, is in the map editor's palette and can be crafted", () => {
    for (const block_type of Object.keys(DECOR_BLOCK_ITEMS) as (keyof typeof DECOR_BLOCK_ITEMS)[]) {
      const item_type_id = DECOR_BLOCK_ITEMS[block_type];
      expect(itemTypeIds).toContain(item_type_id);
      expect(getItemTypeDefinition(item_type_id).use_action).toEqual({ kind: "place_block", block_type });
      expect(rollBlockDrops(block_type, () => 0)).toEqual([{ item_type_id, quantity: 1 }]);
      expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain(block_type);
      expect(listRecipesMaking(item_type_id).length).toBeGreaterThan(0);
    }
  });
});
