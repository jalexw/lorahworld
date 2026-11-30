import { describe, expect, test } from "bun:test";
import {
  BLOCK_TYPES,
  getBlockDisplayScale,
  getBlockTypeDefinition,
  isOrientableBlockType,
  isSolidBlockShape,
} from "./BlockType";
import {
  FORTRESS_BLOCK_TYPES,
  SUIT_OF_ARMOR_DISPLAY_SCALE,
  isFortressBlockType,
} from "./fortress-block-types";
import { BED_BLOCK_TYPES } from "./bed-block-types";
import { blockShapeCollisionBoxes } from "./block-collision-shapes";
import { isGroundCoverBlockType } from "./ground-cover";
import { getItemTypeDefinition, itemTypeIds, type ItemTypeId } from "@/Inventory";
import { rollBlockDrops } from "@/Inventory/block-drops";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@/MapEditor/map-editor-palette";
import { listRecipesMaking } from "@/Crafting";

/** The item that places each castle block. */
const FORTRESS_BLOCK_ITEMS = {
  MOSSY_STONE_BRICKS: "mossy_stone_bricks",
  CRACKED_STONE_BRICKS: "cracked_stone_bricks",
  CHISELED_STONE_BRICKS: "chiseled_stone_bricks",
  ARROW_SLIT: "arrow_slit",
  IRON_PORTCULLIS: "iron_portcullis",
  HERALDIC_BANNER: "heraldic_banner",
  SUIT_OF_ARMOR: "suit_of_armor",
  WEAPON_RACK: "weapon_rack",
  IVY: "ivy",
  COBWEB: "cobweb",
} as const satisfies Record<(typeof FORTRESS_BLOCK_TYPES)[number], ItemTypeId>;

/** The castle blocks only ever found, in the abandoned castles. */
const FOUND_ONLY = new Set<string>(["IRON_PORTCULLIS", "HERALDIC_BANNER", "SUIT_OF_ARMOR", "IVY", "COBWEB"]);

describe("the castle blocks", () => {
  test("are registered block types, appended after every earlier block", () => {
    for (const block_type of FORTRESS_BLOCK_TYPES) {
      expect(isFortressBlockType(block_type)).toBe(true);
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
    const end: number = BLOCK_TYPES.indexOf(BED_BLOCK_TYPES[0]);
    expect(BLOCK_TYPES.slice(end - FORTRESS_BLOCK_TYPES.length, end)).toEqual([...FORTRESS_BLOCK_TYPES]);
    expect(isFortressBlockType("STONE_BRICKS")).toBe(false);
  });

  test("the weathered and carved masonry and the arrow slit are solid stone cubes like the stone bricks", () => {
    for (const block_type of ["MOSSY_STONE_BRICKS", "CRACKED_STONE_BRICKS", "CHISELED_STONE_BRICKS", "ARROW_SLIT"] as const) {
      expect(getBlockTypeDefinition(block_type)).toMatchObject({ shape: "cube", solid: true, material: "stone" });
    }
    // Cracked bricks come apart sooner than whole ones
    expect(getBlockTypeDefinition("CRACKED_STONE_BRICKS").hardness).toBeLessThan(
      getBlockTypeDefinition("STONE_BRICKS").hardness,
    );
  });

  test("the portcullis bars a way as its whole cell, its grating turned across its facing", () => {
    const definition = getBlockTypeDefinition("IRON_PORTCULLIS");
    expect(definition).toMatchObject({ shape: "portcullis", solid: true });
    expect(isSolidBlockShape("portcullis")).toBe(true);
    expect(isOrientableBlockType("IRON_PORTCULLIS")).toBe(true);
    for (const facing of ["north", "east", "south", "west"] as const) {
      expect(blockShapeCollisionBoxes("portcullis", facing)).toBeNull();
    }
  });

  test("the banner, the armour, the rack, the ivy and the cobweb are decorations you walk past", () => {
    for (const block_type of ["HERALDIC_BANNER", "SUIT_OF_ARMOR", "WEAPON_RACK", "IVY", "COBWEB"] as const) {
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.solid).toBe(false);
      expect(isSolidBlockShape(definition.shape)).toBe(false);
    }
    // The armour and the rack stand on the ground; the banner and the ivy hang on a wall
    expect(isGroundCoverBlockType("SUIT_OF_ARMOR")).toBe(true);
    expect(isGroundCoverBlockType("WEAPON_RACK")).toBe(true);
    expect(isGroundCoverBlockType("HERALDIC_BANNER")).toBe(false);
    expect(isGroundCoverBlockType("IVY")).toBe(false);
    for (const block_type of ["HERALDIC_BANNER", "SUIT_OF_ARMOR", "WEAPON_RACK", "IVY"] as const) {
      expect(isOrientableBlockType(block_type)).toBe(true);
    }
    expect(isOrientableBlockType("COBWEB")).toBe(false);
    // A suit of armour stands as tall as a knight
    expect(getBlockDisplayScale("SUIT_OF_ARMOR")).toBe(SUIT_OF_ARMOR_DISPLAY_SCALE);
    expect(SUIT_OF_ARMOR_DISPLAY_SCALE).toBeGreaterThan(1.5);
  });

  test("each is placed by its own item, drops it back and is in the map editor's palette; the masonry and the rack can be made", () => {
    for (const block_type of FORTRESS_BLOCK_TYPES) {
      const item_type_id = FORTRESS_BLOCK_ITEMS[block_type];
      expect(itemTypeIds).toContain(item_type_id);
      expect(getItemTypeDefinition(item_type_id).use_action).toEqual({ kind: "place_block", block_type });
      expect(rollBlockDrops(block_type, () => 0)).toEqual([{ item_type_id, quantity: 1 }]);
      expect(MAP_EDITOR_PALETTE_BLOCK_TYPES).toContain(block_type);
      expect(listRecipesMaking(item_type_id).length > 0).toBe(!FOUND_ONLY.has(block_type));
    }
  });
});
