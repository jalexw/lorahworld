import { describe, expect, test } from "bun:test";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  ITEM_TYPES,
  createInventoryItem,
  getItemTypeDefinition,
  isItemTypeId,
  itemTypeIds,
  listItemTypeDefinitions,
} from "./index";

describe("item type registry", () => {
  test("every item type id has a registered definition", () => {
    for (const item_type_id of itemTypeIds) {
      const definition = getItemTypeDefinition(item_type_id);
      expect(definition.item_type_id).toBe(item_type_id);
      expect(definition.display_name.length).toBeGreaterThan(0);
      expect(definition.icon_path.startsWith("/")).toBe(true);
    }
  });

  test("registry keys match the definitions they hold", () => {
    for (const [key, definition] of Object.entries(ITEM_TYPES)) {
      expect(definition.item_type_id).toBe(key as (typeof itemTypeIds)[number]);
    }
  });

  test("listItemTypeDefinitions returns one definition per item type", () => {
    expect(listItemTypeDefinitions()).toHaveLength(itemTypeIds.length);
  });

  test("isItemTypeId accepts known ids and rejects unknown values", () => {
    expect(isItemTypeId("tree_stick")).toBe(true);
    expect(isItemTypeId("diamond_sword")).toBe(false);
    expect(isItemTypeId(42)).toBe(false);
    expect(isItemTypeId(null)).toBe(false);
  });
});

describe("createInventoryItem", () => {
  test("mints items of the requested type with unique ids", () => {
    const a = createInventoryItem("tree_stick");
    const b = createInventoryItem("tree_stick");
    expect(a.type).toBe("item");
    expect(a.item_type_id).toBe("tree_stick");
    expect(a.quantity).toBe(1);
    expect(a.item_id).not.toBe(b.item_id);
    expect(createInventoryItem("dirt_block", 0, 12).quantity).toBe(12);
    expect(() => createInventoryItem("dirt_block", 0, 0)).toThrow();
  });

  test("every item type declares a positive stack size, tools stacking to one", () => {
    for (const item_type_id of itemTypeIds) {
      const definition = getItemTypeDefinition(item_type_id);
      expect(definition.max_stack_size).toBeGreaterThanOrEqual(1);
      if (
        definition.use_action?.kind === "melee" ||
        definition.use_action?.kind === "spell" ||
        definition.use_action?.kind === "bow" ||
        definition.use_action?.kind === "equip"
      ) {
        expect(definition.max_stack_size).toBe(1);
      } else {
        expect(definition.max_stack_size).toBeGreaterThan(1);
      }
    }
  });
});

describe("inventory capacity", () => {
  test("the inventory is the hotbar row plus three backpack rows", () => {
    expect(HOTBAR_SLOT_COUNT).toBe(10);
    expect(INVENTORY_CAPACITY).toBe(40);
  });
});
