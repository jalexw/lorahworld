import { describe, expect, test } from "bun:test";
import {
  GRIMOIRE_ITEM_TYPE_IDS,
  POTION_ITEM_TYPE_IDS,
  WAND_ITEM_TYPE_IDS,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import { canItemMine } from "./useCombatControls";

describe("canItemMine", () => {
  test("an empty hand, block items and food mine", () => {
    expect(canItemMine(null)).toBe(true);
    expect(canItemMine(getItemTypeDefinition("dirt_block"))).toBe(true);
    expect(canItemMine(getItemTypeDefinition("berries"))).toBe(true);
    expect(canItemMine({ use_action: undefined })).toBe(true);
  });

  test("a plain melee weapon swings instead of mining, a melee tool mines", () => {
    expect(canItemMine(getItemTypeDefinition("tree_stick"))).toBe(false);
    expect(canItemMine(getItemTypeDefinition("stone_axe"))).toBe(true);
  });

  test("spell foci never mine", () => {
    expect(canItemMine(getItemTypeDefinition("fire_staff"))).toBe(false);
    expect(canItemMine(getItemTypeDefinition("water_staff"))).toBe(false);
    expect(canItemMine(getItemTypeDefinition("wind_staff"))).toBe(false);
    expect(canItemMine(getItemTypeDefinition("earth_staff"))).toBe(false);
    expect(canItemMine(getItemTypeDefinition("healing_staff"))).toBe(false);
    for (const wand of WAND_ITEM_TYPE_IDS) {
      expect(canItemMine(getItemTypeDefinition(wand))).toBe(false);
    }
  });

  test("a grimoire is no weapon: left click mines, right click opens it", () => {
    for (const grimoire of GRIMOIRE_ITEM_TYPE_IDS) {
      expect(canItemMine(getItemTypeDefinition(grimoire))).toBe(true);
    }
  });

  test("a potion is drunk on right click, so left click mines", () => {
    for (const potion of POTION_ITEM_TYPE_IDS) {
      expect(canItemMine(getItemTypeDefinition(potion))).toBe(true);
    }
    expect(canItemMine(getItemTypeDefinition("glass_flask"))).toBe(true);
    expect(canItemMine(getItemTypeDefinition("workbench"))).toBe(true);
  });
});
