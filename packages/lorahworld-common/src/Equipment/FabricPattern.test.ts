import { describe, expect, test } from "bun:test";
import { DRESS_ITEM_TYPE_IDS } from "@/Inventory/dress-item-types";
import { HAIR_ACCESSORY_ITEM_TYPE_IDS } from "@/Inventory/hair-accessory-item-types";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { listLootTableDefinitions } from "@/Structures/loot/registry";
import { listCraftingRecipes } from "@/Crafting/recipe-registry";
import { FABRIC_PATTERNS, fabricPatternIds, isFabricPatternId } from "./FabricPattern";
import { getWornItemPattern, listWearableItemTypes } from "./wearables";

const HEX: RegExp = /^#[0-9a-f]{6}$/i;

describe("fabric patterns", () => {
  test("every pattern has a definition under its own id", () => {
    for (const id of fabricPatternIds) {
      expect(FABRIC_PATTERNS[id].pattern_id).toBe(id);
      expect(FABRIC_PATTERNS[id].display_name.length).toBeGreaterThan(0);
    }
    expect(isFabricPatternId("polka_dots")).toBeTrue();
    expect(isFabricPatternId("plaid")).toBeFalse();
  });

  test("every printed wearable names a known pattern in valid colours", () => {
    const printed = listWearableItemTypes().filter((item) => item.wearable?.pattern);
    expect(printed.length).toBeGreaterThanOrEqual(fabricPatternIds.length);
    for (const item of printed) {
      const pattern = item.wearable!.pattern!;
      expect(isFabricPatternId(pattern.pattern_id)).toBeTrue();
      expect(pattern.accent_color).toMatch(HEX);
      if (pattern.detail_color !== undefined) {
        expect(pattern.detail_color).toMatch(HEX);
      }
      expect(pattern.accent_color.toLowerCase()).not.toBe(item.wearable!.default_color.toLowerCase());
    }
    // ...and every pattern is printed on something
    for (const id of fabricPatternIds) {
      expect(printed.some((item) => item.wearable!.pattern!.pattern_id === id)).toBeTrue();
    }
  });

  test("a worn item's print comes from its type; plain cloth has none", () => {
    expect(getWornItemPattern({ item_type_id: "polka_dot_skirt" })?.pattern_id).toBe("polka_dots");
    expect(getWornItemPattern({ item_type_id: "cloth_shirt", color: "#123456" })).toBeNull();
    expect(getWornItemPattern({ item_type_id: "dirt_block" })).toBeNull();
  });
});

describe("dresses and hair accessories", () => {
  test("are worn where they belong", () => {
    for (const id of DRESS_ITEM_TYPE_IDS) {
      expect(["torso", "legs"]).toContain(getItemTypeDefinition(id).wearable?.slot ?? "");
    }
    for (const id of HAIR_ACCESSORY_ITEM_TYPE_IDS) {
      expect(getItemTypeDefinition(id).wearable?.slot).toBe("head");
    }
  });

  test("every one can be found in a chest or made", () => {
    const looted = new Set<string>();
    for (const table of listLootTableDefinitions()) {
      for (const entry of table.entries) looted.add(entry.item_type_id);
      for (const pick of table.picks ?? []) for (const id of pick.item_type_ids) looted.add(id);
    }
    const crafted = new Set<string>(listCraftingRecipes().map((recipe) => recipe.output.item_type_id));
    for (const id of [...DRESS_ITEM_TYPE_IDS, ...HAIR_ACCESSORY_ITEM_TYPE_IDS]) {
      expect(looted.has(id) || crafted.has(id)).toBeTrue();
    }
    expect(crafted.has("flower_crown")).toBeTrue();
  });
});
