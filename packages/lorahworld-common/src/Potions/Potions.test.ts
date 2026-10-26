import { describe, expect, test } from "bun:test";
import {
  MAX_EXTRA_POTION_CHANCE,
  POTIONS,
  findPotionForItemType,
  isPotionDrinkPointless,
  listPotionDefinitions,
  listPotionsLayingEffect,
  potionIds,
  resolveAlchemyModifiers,
  resolvePotionDrink,
} from "./index";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { POTION_ITEM_TYPE_IDS, isPotionItemType } from "@/Inventory/potion-item-types";
import { getStatusEffectDefinition } from "@/StatusEffects/status-effect-registry";
import { createMaxedSkillTreeProgress } from "@/SkillTrees/max-skill-trees";

const HEX = /^#[0-9a-f]{6}$/;

describe("the potion registry", () => {
  test("every potion is keyed by its own id and is a drinkable item", () => {
    for (const potion_id of potionIds) {
      const potion = POTIONS[potion_id];
      expect(potion.potion_id).toBe(potion_id);
      const item = getItemTypeDefinition(potion.item_type_id);
      expect(item.use_action).toEqual({ kind: "drink", potion_id });
      expect(item.display_name).toBe(potion.display_name);
      expect(findPotionForItemType(potion.item_type_id)).toBe(potion);
      expect(isPotionItemType(potion.item_type_id)).toBe(true);
    }
    expect(POTION_ITEM_TYPE_IDS.length).toBe(potionIds.length);
    expect(findPotionForItemType("berries")).toBeNull();
  });

  test("every potion does something, with player buffs only", () => {
    for (const potion of listPotionDefinitions()) {
      const restores = (potion.heal?.amount ?? 0) > 0 || (potion.restore_mana ?? 0) > 0;
      expect(potion.effects.length > 0 || restores).toBe(true);
      for (const grant of potion.effects) {
        expect(getStatusEffectDefinition(grant.effect_id).target).toBe("player");
        expect(grant.duration_seconds).toBeGreaterThan(0);
      }
      expect(potion.colors.light).toMatch(HEX);
      expect(potion.colors.mid).toMatch(HEX);
      expect(potion.colors.dark).toMatch(HEX);
    }
  });

  test("each potion has colours of its own", () => {
    const mids = listPotionDefinitions().map((potion) => potion.colors.mid);
    expect(new Set(mids).size).toBe(mids.length);
  });

  test("the potions laying an effect are found", () => {
    expect(listPotionsLayingEffect("water_breathing").map((potion) => potion.potion_id)).toEqual([
      "water_breathing",
    ]);
    expect(listPotionsLayingEffect("bound")).toEqual([]);
  });
});

describe("drinking", () => {
  const vitals = { health: 50, max_health: 100, mana: 20, max_mana: 100 };

  test("a draught that restores nothing is pointless, one with an effect never is", () => {
    expect(isPotionDrinkPointless(POTIONS.healing, vitals)).toBe(false);
    expect(isPotionDrinkPointless(POTIONS.healing, { ...vitals, health: 100 })).toBe(true);
    expect(isPotionDrinkPointless(POTIONS.mana, { ...vitals, mana: 100 })).toBe(true);
    expect(isPotionDrinkPointless(POTIONS.mana, { ...vitals, health: 100 })).toBe(false);
    expect(
      isPotionDrinkPointless(POTIONS.swiftness, { ...vitals, health: 100, mana: 100 }),
    ).toBe(false);
  });

  test("an alchemist's potions restore more and last longer", () => {
    const plain = resolvePotionDrink(POTIONS.healing);
    expect(plain.heal?.amount).toBe(POTIONS.healing.heal!.amount);
    expect(plain.duration_multiplier).toBe(1);
    const modifiers = resolveAlchemyModifiers({ alchemy: createMaxedSkillTreeProgress("alchemy") });
    expect(modifiers.potency_multiplier).toBeGreaterThan(1);
    expect(modifiers.duration_multiplier).toBeGreaterThan(1);
    expect(modifiers.extra_potion_chance).toBeGreaterThan(0);
    expect(modifiers.extra_potion_chance).toBeLessThanOrEqual(MAX_EXTRA_POTION_CHANCE);
    const strong = resolvePotionDrink(POTIONS.mana, modifiers);
    expect(strong.mana).toBeCloseTo(POTIONS.mana.restore_mana! * modifiers.potency_multiplier);
    expect(resolvePotionDrink(POTIONS.swiftness, modifiers).duration_multiplier).toBe(
      modifiers.duration_multiplier,
    );
  });
});
