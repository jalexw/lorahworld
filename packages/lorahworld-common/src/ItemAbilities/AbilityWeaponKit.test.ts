import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { maxAllSkillTrees } from "@/SkillTrees";
import {
  checkItemAbilityBinding,
  createAbilityWeaponKit,
  getItemBoundAbilitySkills,
  getMasteredItemAbilities,
  listAbilityWeaponItemTypeIds,
} from "./index";

describe("the ability weapon kit", () => {
  test("is one of every staff, the iron sword, the battleaxe and every wand", () => {
    expect(listAbilityWeaponItemTypeIds()).toEqual([
      "fire_staff",
      "water_staff",
      "wind_staff",
      "earth_staff",
      "healing_staff",
      "iron_sword",
      "iron_battleaxe",
      "mage_wand",
      "frost_wand",
      "enchanter_wand",
      "ember_wand",
      "tide_wand",
      "gale_wand",
      "stone_wand",
      "willow_wand",
    ]);
  });

  test("binds each staff's school spells, the grimoire spell among them", () => {
    expect(getMasteredItemAbilities("fire_staff")).toEqual(["wildfire", "hellfire"]);
    expect(getMasteredItemAbilities("healing_staff")).toEqual([
      "sacred_grove",
      "sanctuary",
    ]);
  });

  test("fills a new school's wand with its three deepest spells", () => {
    expect(getMasteredItemAbilities("mage_wand")).toEqual([
      "catastravia",
      "starfall",
      "judradjim",
    ]);
    expect(getMasteredItemAbilities("enchanter_wand")).toEqual([
      "aegis",
      "battle_hymn",
      "wayfarers_blessing",
    ]);
  });

  test("binds the sword's most advanced techniques when the tree has more than fit", () => {
    expect(getMasteredItemAbilities("iron_sword")).toEqual([
      "crushing_blow",
      "whirlwind",
    ]);
    expect(getMasteredItemAbilities("iron_battleaxe")).toEqual([
      "sunder",
      "earthshaker",
    ]);
  });

  test("binds nothing to an item without ability slots", () => {
    expect(getMasteredItemAbilities("stone_axe")).toEqual([]);
  });

  test("every binding is one a master of every tree could make", () => {
    const master = maxAllSkillTrees({});
    for (const { item_type_id, abilities } of createAbilityWeaponKit()) {
      expect(abilities.length).toBeGreaterThan(0);
      const weapon = { ...createInventoryItem(item_type_id, 1), abilities: [...abilities] };
      // The stack holds exactly what was bound: nothing is dropped as invalid
      expect(getItemBoundAbilitySkills(weapon)).toEqual([...abilities]);
      abilities.forEach((skill_id, slot) => {
        expect(checkItemAbilityBinding(weapon, slot, skill_id, master)).toEqual({ ok: true });
      });
    }
  });
});
