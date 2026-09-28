import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { getExperienceForSkillLevel, type PlayerSkills, type SkillId } from "@/SkillTrees";
import {
  canItemCastSpell,
  canItemMakeStrike,
  checkItemAbilityBinding,
  cycleItemAbilityIndex,
  describeSkillAbility,
  getItemAbilitySlots,
  getItemBoundAbilitySkills,
  getItemInnateAbility,
  listItemAbilityOptions,
  placeAbilityInSlots,
  resolveItemAbilityIndex,
  setItemAbility,
} from "./index";

function item(item_type_id: ItemTypeId, abilities?: SkillId[]): IInventoryItem {
  return {
    ...createInventoryItem(item_type_id, 1),
    ...(abilities ? { abilities } : {}),
  };
}

/** A caster who has learned the given fire magic ranks (with the levels to afford them). */
const FIRE_ADEPT: PlayerSkills = {
  fire_magic: {
    experience: getExperienceForSkillLevel(10),
    ranks: { kindling: 1, ember_volley: 1, meteor: 1 },
  },
};

const SWORDSMAN: PlayerSkills = {
  swordsmanship: {
    experience: getExperienceForSkillLevel(11),
    ranks: { honed_edge: 1, thrust: 1, crushing_blow: 1 },
  },
};

describe("A weapon's own ability", () => {
  test("a staff's is its spell, a melee weapon's its strike, anything else none", () => {
    expect(getItemInnateAbility("fire_staff")).toEqual({ kind: "spell", spell_id: "fireball" });
    expect(getItemInnateAbility("healing_staff")).toEqual({
      kind: "spell",
      spell_id: "healing_orb",
    });
    expect(getItemInnateAbility("iron_sword")).toEqual({
      kind: "melee_strike",
      strike_id: "sword_slash",
    });
    // A melee weapon naming no strike swings
    expect(getItemInnateAbility("tree_stick")).toEqual({
      kind: "melee_strike",
      strike_id: "swing",
    });
    expect(getItemInnateAbility("hunting_bow")).toBeNull();
    expect(getItemInnateAbility("dirt_block")).toBeNull();
  });

  test("the staves and the sword hold their own tree's abilities", () => {
    expect(getItemAbilitySlots("fire_staff")?.tree_id).toBe("fire_magic");
    expect(getItemAbilitySlots("water_staff")?.tree_id).toBe("water_magic");
    expect(getItemAbilitySlots("wind_staff")?.tree_id).toBe("wind_magic");
    expect(getItemAbilitySlots("earth_staff")?.tree_id).toBe("earth_magic");
    expect(getItemAbilitySlots("healing_staff")?.tree_id).toBe("life_magic");
    expect(getItemAbilitySlots("iron_sword")?.tree_id).toBe("swordsmanship");
    expect(getItemAbilitySlots("tree_stick")).toBeNull();
    expect(getItemAbilitySlots("hunting_bow")).toBeNull();
  });
});

describe("Binding abilities to a weapon", () => {
  test("only a learned ability of the weapon's own tree goes in, within its slots", () => {
    const staff = item("fire_staff");
    expect(checkItemAbilityBinding(staff, 0, "ember_volley", FIRE_ADEPT)).toEqual({ ok: true });
    expect(checkItemAbilityBinding(staff, 0, "ember_volley", {})).toEqual({
      ok: false,
      reason: "not_learned",
    });
    expect(checkItemAbilityBinding(staff, 0, "kindling", FIRE_ADEPT)).toEqual({
      ok: false,
      reason: "not_an_ability",
    });
    expect(checkItemAbilityBinding(staff, 0, "thrust", SWORDSMAN)).toEqual({
      ok: false,
      reason: "wrong_tree",
    });
    expect(checkItemAbilityBinding(staff, 2, "ember_volley", FIRE_ADEPT)).toEqual({
      ok: false,
      reason: "slot_out_of_range",
    });
    expect(checkItemAbilityBinding(item("tree_stick"), 0, "thrust", SWORDSMAN)).toEqual({
      ok: false,
      reason: "no_ability_slots",
    });
    // Clearing a slot needs nothing learned
    expect(checkItemAbilityBinding(staff, 1, null, {})).toEqual({ ok: true });
  });

  test("slots are packed: binding past the end appends, clearing closes the gap", () => {
    expect(placeAbilityInSlots([], 1, "ember_volley")).toEqual(["ember_volley"]);
    expect(placeAbilityInSlots(["ember_volley"], 1, "meteor")).toEqual([
      "ember_volley",
      "meteor",
    ]);
    expect(placeAbilityInSlots(["ember_volley", "meteor"], 0, null)).toEqual(["meteor"]);
    expect(placeAbilityInSlots(["ember_volley"], 3, null)).toEqual(["ember_volley"]);
  });

  test("binding one already on the weapon moves it instead of doubling it", () => {
    expect(placeAbilityInSlots(["ember_volley", "meteor"], 0, "meteor")).toEqual([
      "meteor",
      "ember_volley",
    ]);
    expect(placeAbilityInSlots(["ember_volley"], 1, "ember_volley")).toEqual(["ember_volley"]);
  });

  test("setItemAbility hands back the rebound stack, or null when refused or unchanged", () => {
    const staff = item("fire_staff");
    const taught = setItemAbility(staff, 0, "ember_volley", FIRE_ADEPT);
    expect(taught?.abilities).toEqual(["ember_volley"]);
    expect(taught?.item_id).toBe(staff.item_id);
    // The input is left alone
    expect(staff.abilities).toBeUndefined();

    expect(setItemAbility(staff, 0, "ember_volley", {})).toBeNull();
    expect(setItemAbility(taught!, 0, "ember_volley", FIRE_ADEPT)).toBeNull();

    // Clearing the last one leaves no empty list behind
    const cleared = setItemAbility(taught!, 0, null, {});
    expect(cleared).not.toBeNull();
    expect("abilities" in cleared!).toBeFalse();
  });

  test("bindings the weapon cannot hold are not trusted", () => {
    const staff = item("fire_staff", ["thrust", "ember_volley", "ember_volley", "meteor"]);
    expect(getItemBoundAbilitySkills(staff)).toEqual(["ember_volley"]);
  });
});

describe("Using a weapon's abilities", () => {
  test("its options are its own ability, then each bound one marked learned or not", () => {
    const staff = item("fire_staff", ["ember_volley", "meteor"]);
    const novice: PlayerSkills = {
      fire_magic: { experience: getExperienceForSkillLevel(5), ranks: { kindling: 1, ember_volley: 1 } },
    };
    expect(listItemAbilityOptions(staff, novice)).toEqual([
      { source: "innate", ability: { kind: "spell", spell_id: "fireball" }, learned: true },
      {
        source: "bound",
        skill_id: "ember_volley",
        ability_slot: 0,
        ability: { kind: "spell", spell_id: "ember_volley" },
        learned: true,
      },
      {
        source: "bound",
        skill_id: "meteor",
        ability_slot: 1,
        ability: { kind: "spell", spell_id: "meteor" },
        learned: false,
      },
    ]);
  });

  test("a staff casts its own spells and the learned ones bound to it, nothing else", () => {
    const staff = item("fire_staff", ["ember_volley"]);
    expect(canItemCastSpell(staff, "fireball", {})).toBeTrue();
    expect(canItemCastSpell(staff, "ember_volley", FIRE_ADEPT)).toBeTrue();
    // Bound but not learned: someone else's staff
    expect(canItemCastSpell(staff, "ember_volley", {})).toBeFalse();
    // Learned but not bound
    expect(canItemCastSpell(staff, "meteor", FIRE_ADEPT)).toBeFalse();
    expect(canItemCastSpell(staff, "waterball", FIRE_ADEPT)).toBeFalse();
    // The healing staff's right click
    expect(canItemCastSpell(item("healing_staff"), "mend", {})).toBeTrue();
    expect(canItemCastSpell(item("iron_sword"), "fireball", {})).toBeFalse();
  });

  test("a sword makes its own slash and the learned techniques bound to it", () => {
    const sword = item("iron_sword", ["thrust"]);
    expect(canItemMakeStrike(sword, "sword_slash", {})).toBeTrue();
    expect(canItemMakeStrike(sword, "thrust", SWORDSMAN)).toBeTrue();
    expect(canItemMakeStrike(sword, "thrust", {})).toBeFalse();
    expect(canItemMakeStrike(sword, "crushing_blow", SWORDSMAN)).toBeFalse();
    expect(canItemMakeStrike(item("tree_stick"), "swing", {})).toBeTrue();
    expect(canItemMakeStrike(item("tree_stick"), "sword_slash", {})).toBeFalse();
    expect(canItemMakeStrike(item("fire_staff"), "swing", {})).toBeFalse();
  });

  test("the selection falls back to the weapon's own ability and cycles past the unlearned", () => {
    const options = listItemAbilityOptions(item("fire_staff", ["meteor", "ember_volley"]), {
      fire_magic: { experience: 500, ranks: { kindling: 1, ember_volley: 1 } },
    });
    // meteor (index 1) is not learned
    expect(resolveItemAbilityIndex(options, undefined)).toBe(0);
    expect(resolveItemAbilityIndex(options, 1)).toBe(0);
    expect(resolveItemAbilityIndex(options, 2)).toBe(2);
    expect(resolveItemAbilityIndex(options, 7)).toBe(0);
    expect(cycleItemAbilityIndex(options, 0)).toBe(2);
    expect(cycleItemAbilityIndex(options, 2)).toBe(0);
    expect(cycleItemAbilityIndex(options, 0, -1)).toBe(2);
    expect(cycleItemAbilityIndex([], undefined)).toBe(-1);
  });

  test("every ability describes itself from its registry", () => {
    expect(describeSkillAbility({ kind: "spell", spell_id: "meteor" })).toMatchObject({
      display_name: "Meteor",
      icon_path: "/spells/meteor.png",
    });
    expect(describeSkillAbility({ kind: "melee_strike", strike_id: "whirlwind" })).toMatchObject({
      display_name: "Whirlwind",
      icon_path: "/strikes/whirlwind.png",
    });
  });
});
