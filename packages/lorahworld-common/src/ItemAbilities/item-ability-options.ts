// item-ability-options.ts
//
// What a weapon can do: its own ability (the staff's spell, the sword's
// slash — from its item type's `use_action`) followed by the ability
// skills bound to it (`IInventoryItem.abilities`), each marked with
// whether the character holding it has learned the skill. A weapon picked
// up from someone else keeps their bindings, but only what its new owner
// has learned can be used. Pure: the server gates casts and strikes with
// it, the client builds the ability bar and cycles the selection with it.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IItemAbilitySlots } from "@/Inventory/item-ability-slots";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { DEFAULT_MELEE_STRIKE_ID } from "@/Combat/MeleeStrike";
import {
  getSkillDefinition,
  getSkillRank,
  getSkillTreeProgress,
  isAbilitySkill,
  isSkillId,
  type PlayerSkills,
  type SkillAbility,
  type SkillId,
} from "@/SkillTrees";

/** One thing a weapon can do, in the order the player cycles through them. */
export type TItemAbilityOption =
  /** The weapon's own ability: always there, needs no skill. */
  | { readonly source: "innate"; readonly ability: SkillAbility; readonly learned: true }
  /** An ability skill bound to the weapon, in its `ability_slot`. */
  | {
      readonly source: "bound";
      readonly skill_id: SkillId;
      readonly ability_slot: number;
      readonly ability: SkillAbility;
      /** Whether the holder has learned it (only then can it be used). */
      readonly learned: boolean;
    };

/** The weapon's own ability, or null for an item that has none. */
export function getItemInnateAbility(item_type_id: ItemTypeId): SkillAbility | null {
  const useAction = getItemTypeDefinition(item_type_id).use_action;
  switch (useAction?.kind) {
    case "spell":
      return { kind: "spell", spell_id: useAction.spell_id };
    case "melee":
      return {
        kind: "melee_strike",
        strike_id: useAction.strike_id ?? DEFAULT_MELEE_STRIKE_ID,
      };
    default:
      return null;
  }
}

/** How many abilities (and of which tree) the item type holds, or null. */
export function getItemAbilitySlots(item_type_id: ItemTypeId): IItemAbilitySlots | null {
  return getItemTypeDefinition(item_type_id).ability_slots ?? null;
}

/** Whether a character has learned an ability skill (rank 1 in its tree). */
export function isAbilitySkillLearned(
  skills: PlayerSkills | null | undefined,
  skill_id: SkillId,
): boolean {
  const skill = getSkillDefinition(skill_id);
  return getSkillRank(getSkillTreeProgress(skills, skill.tree_id), skill_id) >= 1;
}

/**
 * The bound skills a stack really holds: ability skills of the item's
 * tree, within its slot count, each once. Anything else on the stack (an
 * id retired from the registry, a binding the item type no longer allows)
 * is ignored rather than trusted.
 */
export function getItemBoundAbilitySkills(
  item: Pick<IInventoryItem, "item_type_id" | "abilities">,
): SkillId[] {
  const slots = getItemAbilitySlots(item.item_type_id);
  if (!slots || !item.abilities) {
    return [];
  }
  const bound: SkillId[] = [];
  for (const skill_id of item.abilities.slice(0, slots.count)) {
    if (!isSkillId(skill_id) || bound.includes(skill_id)) {
      continue;
    }
    const skill = getSkillDefinition(skill_id);
    if (isAbilitySkill(skill) && skill.tree_id === slots.tree_id) {
      bound.push(skill_id);
    }
  }
  return bound;
}

/** Everything the weapon can do: its own ability first, then the bound ones. */
export function listItemAbilityOptions(
  item: Pick<IInventoryItem, "item_type_id" | "abilities">,
  skills: PlayerSkills | null | undefined,
): TItemAbilityOption[] {
  const options: TItemAbilityOption[] = [];
  const innate = getItemInnateAbility(item.item_type_id);
  if (innate) {
    options.push({ source: "innate", ability: innate, learned: true });
  }
  getItemBoundAbilitySkills(item).forEach((skill_id, ability_slot) => {
    const skill = getSkillDefinition(skill_id);
    if (!isAbilitySkill(skill)) {
      return;
    }
    options.push({
      source: "bound",
      skill_id,
      ability_slot,
      ability: skill.ability,
      learned: isAbilitySkillLearned(skills, skill_id),
    });
  });
  return options;
}

/**
 * Whether the holder can cast this spell with this item: it is the
 * focus's own spell (left or right click), or a learned spell bound to it.
 */
export function canItemCastSpell(
  item: Pick<IInventoryItem, "item_type_id" | "abilities">,
  spell_id: string,
  skills: PlayerSkills | null | undefined,
): boolean {
  const useAction = getItemTypeDefinition(item.item_type_id).use_action;
  if (useAction?.kind !== "spell") {
    return false;
  }
  if (useAction.spell_id === spell_id || useAction.secondary_spell_id === spell_id) {
    return true;
  }
  return listItemAbilityOptions(item, skills).some(
    (option) =>
      option.learned &&
      option.ability.kind === "spell" &&
      option.ability.spell_id === spell_id,
  );
}

/**
 * Whether the holder can make this strike with this item: it is the
 * weapon's own strike, or a learned technique bound to it.
 */
export function canItemMakeStrike(
  item: Pick<IInventoryItem, "item_type_id" | "abilities">,
  strike_id: string,
  skills: PlayerSkills | null | undefined,
): boolean {
  if (getItemTypeDefinition(item.item_type_id).use_action?.kind !== "melee") {
    return false;
  }
  return listItemAbilityOptions(item, skills).some(
    (option) =>
      option.learned &&
      option.ability.kind === "melee_strike" &&
      option.ability.strike_id === strike_id,
  );
}
