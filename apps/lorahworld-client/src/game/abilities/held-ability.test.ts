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

  test("breaths, lingering zones, barrages, a pull and a storm step read on one line", () => {
    // A cone: its range and width, and what rides on it
    expect(describeAbilityStats({ kind: "spell", spell_id: "dragons_breath" })).toBe(
      "34 mana · 5 s recast · 22 damage in a cone (6 range, 52° wide), Burning 3 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "tidal_wave" })).toBe(
      "42 mana · 8 s recast · 20 damage in a cone (8 range, 80° wide), knocked back 4, Chilled 3 s",
    );
    // A zone: per pulse, how often, how long, where and how wide
    expect(describeAbilityStats({ kind: "spell", spell_id: "wildfire" })).toBe(
      "55 mana · 14 s recast · 9 damage each second for 6 s where you aim (3.5 radius), Burning 2 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "sacred_grove" })).toBe(
      "55 mana · 22 s recast · heals 6 each second for 10 s where you aim (4.5 radius)",
    );
    // A barrage: how many fall, each one's damage, how widely, and its riders
    expect(describeAbilityStats({ kind: "spell", spell_id: "starfall" })).toBe(
      "70 mana · 15 s recast · 10 × 16 damage from the sky where you aim (4.5 radius)",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "hailstorm" })).toBe(
      "58 mana · 13 s recast · 12 × 10 damage from the sky where you aim (4 radius), Chilled 2 s",
    );
    // A strike that drags mobs in, and one that throws them back
    expect(describeAbilityStats({ kind: "spell", spell_id: "gravity_well" })).toBe(
      "48 mana · 12 s recast · 14 damage where you aim (5.5 radius), drags mobs in 3.5 blocks, Bound 1.2 s",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "repulse" })).toBe(
      "30 mana · 8 s recast · 10 damage around you (5 radius), knocked back 6, Bound 1 s",
    );
    // A blink that strikes its path, and one that only carries you
    expect(describeAbilityStats({ kind: "spell", spell_id: "storm_step" })).toBe(
      "32 mana · 7 s recast · teleports you up to 8 blocks, strikes every mob within 1.6 blocks of its path for 24",
    );
    expect(describeAbilityStats({ kind: "spell", spell_id: "blink" })).toBe(
      "20 mana · 6 s recast · teleports you up to 9 blocks",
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
