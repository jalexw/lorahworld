import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";
import { nextHeldAbilityIndex, resolveHeldAbilities } from "./held-ability";
import {
  describeAbilityStats,
  formatWeaponList,
  listAbilityWeaponNames,
} from "./ability-summary";

const FIRE: Parameters<typeof resolveHeldAbilities>[1] = {
  fire_magic: {
    experience: getExperienceForSkillLevel(10),
    ranks: { kindling: 1, ember_volley: 1 },
  },
};

describe("The held weapon's abilities", () => {
  test("an item without abilities has none to hold", () => {
    expect(resolveHeldAbilities(null, FIRE, {})).toBeNull();
    expect(resolveHeldAbilities(createInventoryItem("dirt_block", 1), FIRE, {})).toBeNull();
    expect(resolveHeldAbilities(createInventoryItem("hunting_bow", 1), FIRE, {})).toBeNull();
  });

  test("the selection is remembered per weapon and falls back to its own ability", () => {
    const staff = { ...createInventoryItem("fire_staff", 1), abilities: ["ember_volley" as const] };
    const unselected = resolveHeldAbilities(staff, FIRE, {});
    expect(unselected!.index).toBe(0);
    expect(unselected!.option!.ability).toEqual({ kind: "spell", spell_id: "fireball" });

    const selected = resolveHeldAbilities(staff, FIRE, { [staff.item_id]: 1 });
    expect(selected!.option!.ability).toEqual({ kind: "spell", spell_id: "ember_volley" });

    // Someone who never learned it holds the same staff: back to the fireball
    expect(resolveHeldAbilities(staff, {}, { [staff.item_id]: 1 })!.index).toBe(0);
  });

  test("R cycles through what can be used, and does nothing with nothing to switch to", () => {
    const staff = { ...createInventoryItem("fire_staff", 1), abilities: ["ember_volley" as const] };
    expect(nextHeldAbilityIndex(resolveHeldAbilities(staff, FIRE, {}), 1)).toBe(1);
    expect(nextHeldAbilityIndex(resolveHeldAbilities(staff, FIRE, { [staff.item_id]: 1 }), 1)).toBe(0);
    expect(nextHeldAbilityIndex(resolveHeldAbilities(staff, {}, {}), 1)).toBeNull();
    expect(nextHeldAbilityIndex(null, 1)).toBeNull();
  });
});

describe("Ability summaries", () => {
  test("a spell's and a strike's numbers read on one line", () => {
    expect(describeAbilityStats({ kind: "spell", spell_id: "ember_volley" })).toBe(
      "30 mana · 1.2 s · 3 × 12 damage",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "renewal" })).toBe(
      "40 mana · 4 s · heals you 60 over 6 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "flower_field" })).toBe(
      "25 mana · 3 s · up to 18 flowers",
    );
    expect(describeAbilityStats({ kind: "melee_strike", strike_id: "whirlwind" })).toBe(
      "20 damage · 3 reach · all around · 2.5 s",
    );
  });

  test("buffs, auras, strikes and debuff riders read on one line, a recast in place of the cooldown", () => {
    expect(describeAbilityStats({ kind: "spell", spell_id: "haste" })).toBe(
      "25 mana · 20 s recast · Haste 15 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "water_walking" })).toBe(
      "30 mana · 20 s recast · party in 6: Water Walking 30 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "sanctuary" })).toBe(
      "70 mana · 20 s recast · party in 8: heals 60 over 8 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "hellfire" })).toBe(
      "70 mana · 12 s recast · 55 damage where you aim (3.5 radius), Burning 4 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "earthquake" })).toBe(
      "70 mana · 14 s recast · 45 damage around you (6 radius), Chilled 3 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "sorganeil" })).toBe(
      "35 mana · 12 s recast · 5 damage, Bound 4 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "catastravia" })).toBe(
      "60 mana · 10 s recast · 9 × 12 damage",
    );
  });

  test("the weapons holding a tree's abilities are listed by name", () => {
    expect(listAbilityWeaponNames("fire_magic")).toEqual(["Fire Staff", "Ember Wand"]);
    expect(listAbilityWeaponNames("arcane_magic")).toEqual(["Mage's Wand"]);
    expect(listAbilityWeaponNames("swordsmanship")).toEqual(["Iron Sword"]);
    expect(listAbilityWeaponNames("axemanship")).toEqual(["Iron Battleaxe"]);
    expect(formatWeaponList(["Fire Staff"])).toBe("a Fire Staff");
    expect(formatWeaponList(["Iron Sword"])).toBe("an Iron Sword");
    expect(formatWeaponList(["Fire Staff", "Iron Sword"])).toBe("a Fire Staff or an Iron Sword");
  });
});
