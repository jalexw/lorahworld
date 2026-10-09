// ability-weapon-kit.ts
//
// One of every weapon that can be taught abilities — every item type with
// `ability_slots`: the five staves and the iron sword today — each with its
// tree's abilities already bound. The admin `/loadout` command hands this out.
// Registry-driven, so a new ability weapon joins the kit by existing.

import { itemTypeIds, type ItemTypeId } from "@/Inventory/ItemTypeId";
import { listAbilitySkillsInTree, type SkillId } from "@/SkillTrees";
import { getItemAbilitySlots } from "./item-ability-options";

/** A weapon and the ability skills bound to it, in slot order. */
export interface IAbilityWeaponLoadout {
  readonly item_type_id: ItemTypeId;
  readonly abilities: readonly SkillId[];
}

/** Every item type that holds abilities, in registry order. */
export function listAbilityWeaponItemTypeIds(): readonly ItemTypeId[] {
  return itemTypeIds.filter((item_type_id) => getItemAbilitySlots(item_type_id) !== null);
}

/**
 * What a master of the weapon's tree would bind to it: the tree's most
 * advanced ability skills (the deepest rows) that fit the weapon's slots,
 * in tree order. Empty for an item that holds no abilities.
 */
export function getMasteredItemAbilities(item_type_id: ItemTypeId): SkillId[] {
  const slots = getItemAbilitySlots(item_type_id);
  if (!slots) {
    return [];
  }
  const abilities = listAbilitySkillsInTree(slots.tree_id);
  return abilities
    .slice(Math.max(0, abilities.length - slots.count))
    .map((skill) => skill.skill_id);
}

/** One of each ability weapon, fully taught ({@link getMasteredItemAbilities}). */
export function createAbilityWeaponKit(): readonly IAbilityWeaponLoadout[] {
  return listAbilityWeaponItemTypeIds().map((item_type_id) => ({
    item_type_id,
    abilities: getMasteredItemAbilities(item_type_id),
  }));
}
