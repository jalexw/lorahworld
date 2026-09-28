// item-abilities-panel-view.ts
//
// What the inventory menu's abilities panel shows for a weapon: its own
// ability, its ability slots (each bound ability, and whether the player
// has learned it), and the abilities of its tree the player could bind or
// has yet to learn. Pure, so the panel is a thin renderer.

import {
  getItemTypeDefinition,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";
import {
  getItemAbilitySlots,
  getItemBoundAbilitySkills,
  getItemInnateAbility,
  isAbilitySkillLearned,
} from "@lorahworld/common/ItemAbilities";
import {
  getSkillTreeDefinition,
  listAbilitySkillsInTree,
  type PlayerSkills,
  type SkillId,
} from "@lorahworld/common/SkillTrees";
import { summarizeAbility, type IAbilitySummary } from "./ability-summary";

export interface IAbilitySlotView {
  skill_id: SkillId;
  summary: IAbilitySummary;
  learned: boolean;
}

export interface IItemAbilitiesPanelView {
  inventory_slot: number;
  item_name: string;
  tree_name: string;
  /** The weapon's own ability (always there). */
  innate: IAbilitySummary | null;
  /** One entry per ability slot, null where nothing is bound. */
  slots: (IAbilitySlotView | null)[];
  /** The tree's abilities the player has learned, and whether each is on the weapon. */
  learned: (IAbilitySlotView & { bound: boolean; skill_name: string })[];
  /** The tree's abilities still to learn (in the skills dialog). */
  unlearned: (IAbilitySlotView & { skill_name: string })[];
  /** Where a newly bound ability goes (null when every slot is taken). */
  first_empty_slot: number | null;
}

/**
 * Which inventory slot the panel is about: the picked-up stack when it can
 * hold abilities, otherwise the held one when it can, otherwise none.
 */
export function pickAbilitiesPanelSlot(
  slots: readonly (IInventoryItem | null)[],
  pickedSlot: number | null,
  equippedSlot: number,
): number | null {
  for (const index of [pickedSlot, equippedSlot]) {
    const item = index !== null ? (slots[index] ?? null) : null;
    if (item && getItemAbilitySlots(item.item_type_id)) {
      return index;
    }
  }
  return null;
}

export function buildItemAbilitiesPanelView(
  slots: readonly (IInventoryItem | null)[],
  inventory_slot: number,
  skills: PlayerSkills,
): IItemAbilitiesPanelView | null {
  const item = slots[inventory_slot] ?? null;
  const abilitySlots = item ? getItemAbilitySlots(item.item_type_id) : null;
  if (!item || !abilitySlots) {
    return null;
  }
  const innate = getItemInnateAbility(item.item_type_id);
  const bound: SkillId[] = getItemBoundAbilitySkills(item);
  const tree = getSkillTreeDefinition(abilitySlots.tree_id);
  const abilities = listAbilitySkillsInTree(abilitySlots.tree_id);
  const toView = (skill_id: SkillId): IAbilitySlotView => {
    const skill = abilities.find((entry) => entry.skill_id === skill_id)!;
    return {
      skill_id,
      summary: summarizeAbility(skill.ability),
      learned: isAbilitySkillLearned(skills, skill_id),
    };
  };
  const slotViews: (IAbilitySlotView | null)[] = Array.from(
    { length: abilitySlots.count },
    (_, index) => (bound[index] ? toView(bound[index]!) : null),
  );
  const first_empty_slot: number = slotViews.findIndex((slot) => slot === null);
  return {
    inventory_slot,
    item_name: getItemTypeDefinition(item.item_type_id).display_name,
    tree_name: tree.display_name,
    innate: innate ? summarizeAbility(innate) : null,
    slots: slotViews,
    learned: abilities
      .filter((skill) => isAbilitySkillLearned(skills, skill.skill_id))
      .map((skill) => ({
        ...toView(skill.skill_id),
        bound: bound.includes(skill.skill_id),
        skill_name: skill.display_name,
      })),
    unlearned: abilities
      .filter((skill) => !isAbilitySkillLearned(skills, skill.skill_id))
      .map((skill) => ({ ...toView(skill.skill_id), skill_name: skill.display_name })),
    first_empty_slot: first_empty_slot >= 0 ? first_empty_slot : null,
  };
}
