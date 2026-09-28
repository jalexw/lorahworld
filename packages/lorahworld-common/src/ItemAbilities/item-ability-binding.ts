// item-ability-binding.ts
//
// Binding a learned ability skill to a weapon, and taking it off again —
// pure functions of the item stack and the character's skills, shared by
// the server (which decides, `setItemAbility`) and the inventory menu's
// abilities panel (which greys out what the server would refuse).

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import {
  getSkillDefinition,
  isAbilitySkill,
  type PlayerSkills,
  type SkillId,
} from "@/SkillTrees";
import {
  getItemAbilitySlots,
  getItemBoundAbilitySkills,
  isAbilitySkillLearned,
} from "./item-ability-options";

/** Why an ability cannot go into (or come out of) a weapon's slot. */
export type TItemAbilityBindRefusal =
  /** The item holds no abilities at all. */
  | "no_ability_slots"
  /** The slot index is past the item's slot count. */
  | "slot_out_of_range"
  /** The skill is a passive, not an ability. */
  | "not_an_ability"
  /** The ability belongs to another tree than the weapon's. */
  | "wrong_tree"
  /** The character has not learned the ability. */
  | "not_learned";

export type TItemAbilityBindCheck =
  | { ok: true }
  | { ok: false; reason: TItemAbilityBindRefusal };

/**
 * Whether `skill_id` can go into the weapon's `ability_slot` (or, for
 * null, whether the slot can be cleared). Only learned abilities of the
 * weapon's own tree can be bound; anything bound can be taken off.
 */
export function checkItemAbilityBinding(
  item: Pick<IInventoryItem, "item_type_id" | "abilities">,
  ability_slot: number,
  skill_id: SkillId | null,
  skills: PlayerSkills | null | undefined,
): TItemAbilityBindCheck {
  const slots = getItemAbilitySlots(item.item_type_id);
  if (!slots) {
    return { ok: false, reason: "no_ability_slots" };
  }
  if (!Number.isInteger(ability_slot) || ability_slot < 0 || ability_slot >= slots.count) {
    return { ok: false, reason: "slot_out_of_range" };
  }
  if (skill_id === null) {
    return { ok: true };
  }
  const skill = getSkillDefinition(skill_id);
  if (!isAbilitySkill(skill)) {
    return { ok: false, reason: "not_an_ability" };
  }
  if (skill.tree_id !== slots.tree_id) {
    return { ok: false, reason: "wrong_tree" };
  }
  if (!isAbilitySkillLearned(skills, skill_id)) {
    return { ok: false, reason: "not_learned" };
  }
  return { ok: true };
}

/**
 * The bound list with `skill_id` put in `ability_slot` (null clears it).
 * Slots are packed — the list has no holes — so a slot past the end adds
 * to it, and clearing one closes the gap. An ability already bound
 * elsewhere on the weapon moves (swapping with whatever was in the slot)
 * rather than appearing twice.
 */
export function placeAbilityInSlots(
  bound: readonly SkillId[],
  ability_slot: number,
  skill_id: SkillId | null,
): SkillId[] {
  const next: SkillId[] = [...bound];
  if (skill_id === null) {
    if (ability_slot < next.length) {
      next.splice(ability_slot, 1);
    }
    return next;
  }
  const existing: number = next.indexOf(skill_id);
  if (ability_slot < next.length) {
    if (existing >= 0) {
      next[existing] = next[ability_slot]!;
    }
    next[ability_slot] = skill_id;
    return next;
  }
  if (existing >= 0) {
    next.splice(existing, 1);
  }
  next.push(skill_id);
  return next;
}

/**
 * The item with `skill_id` bound in `ability_slot` (or the slot cleared),
 * or null when the binding is refused ({@link checkItemAbilityBinding}) or
 * would change nothing.
 */
export function setItemAbility<T extends Pick<IInventoryItem, "item_type_id" | "abilities">>(
  item: T,
  ability_slot: number,
  skill_id: SkillId | null,
  skills: PlayerSkills | null | undefined,
): T | null {
  if (!checkItemAbilityBinding(item, ability_slot, skill_id, skills).ok) {
    return null;
  }
  const before: SkillId[] = getItemBoundAbilitySkills(item);
  const after: SkillId[] = placeAbilityInSlots(before, ability_slot, skill_id);
  const unchanged: boolean =
    after.length === before.length && after.every((id, index) => id === before[index]) &&
    (item.abilities?.length ?? 0) === before.length;
  if (unchanged) {
    return null;
  }
  const { abilities: _previous, ...rest } = item;
  void _previous;
  return (after.length > 0 ? { ...rest, abilities: after } : { ...rest }) as T;
}
