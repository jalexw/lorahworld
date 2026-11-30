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
  addItemToInventory,
  createEmptyInventorySlots,
  createInventoryItemSchema,
  getInventoryItemAttributes,
  haveSameInventoryItemAttributes,
} from "./index";
import { z } from "zod";
import { listRecipesUsing } from "@/Crafting/recipe-registry";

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
      // A crafting material stacks, even one you can swing (the tree stick)
      if (listRecipesUsing(item_type_id).length > 0) {
        expect(definition.max_stack_size).toBeGreaterThan(1);
        continue;
      }
      if (
        definition.use_action?.kind === "melee" ||
        definition.use_action?.kind === "spell" ||
        definition.use_action?.kind === "bow" ||
        definition.use_action?.kind === "equip" ||
        definition.use_action?.kind === "till" ||
        definition.use_action?.kind === "shear" ||
        definition.use_action?.kind === "fish" ||
        definition.use_action?.kind === "study"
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

describe("Item attributes: dyes and bound abilities", () => {
  test("stacks only top up stacks with the same attributes, and fresh ones carry them", () => {
    const slots = createEmptyInventorySlots();
    slots[0] = { ...createInventoryItem("fire_staff", 1), abilities: ["ember_volley"] };
    const { slots: next } = addItemToInventory(slots, "fire_staff", 1, 2, {
      abilities: ["meteor"],
    });
    expect(next[0]!.abilities).toEqual(["ember_volley"]);
    expect(next[1]!.abilities).toEqual(["meteor"]);
    expect(next[1]!.item_type_id).toBe("fire_staff");
  });

  test("plain stacks gain no attributes", () => {
    const { slots } = addItemToInventory(createEmptyInventorySlots(), "dirt_block", 3);
    expect("abilities" in slots[0]!).toBeFalse();
    expect("color" in slots[0]!).toBeFalse();
  });

  test("attribute comparisons treat absent and empty abilities alike", () => {
    expect(haveSameInventoryItemAttributes({}, { abilities: [] })).toBeTrue();
    expect(haveSameInventoryItemAttributes({ color: "#ff0000" }, {})).toBeFalse();
    expect(
      haveSameInventoryItemAttributes({ abilities: ["thrust"] }, { abilities: ["thrust"] }),
    ).toBeTrue();
    expect(
      haveSameInventoryItemAttributes(
        { abilities: ["thrust", "whirlwind"] },
        { abilities: ["whirlwind", "thrust"] },
      ),
    ).toBeFalse();
    expect(getInventoryItemAttributes({ abilities: [] })).toEqual({});
  });

  test("the item schema takes bound abilities, once each and within the slot cap", () => {
    const schema = createInventoryItemSchema(z);
    const staff = { ...createInventoryItem("fire_staff", 1), abilities: ["ember_volley"] };
    expect(schema.safeParse(staff).success).toBeTrue();
    expect(schema.safeParse({ ...staff, abilities: ["ember_volley", "ember_volley"] }).success).toBeFalse();
    expect(schema.safeParse({ ...staff, abilities: ["not_a_skill"] }).success).toBeFalse();
  });
});
