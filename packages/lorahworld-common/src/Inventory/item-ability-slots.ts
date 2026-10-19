import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";

/**
 * A weapon that can be taught abilities: which tree's ability skills it
 * holds (a fire staff: fire magic; a sword: swordsmanship; a battleaxe:
 * axemanship) and how many can
 * be bound to one at a time. The bound skills ride on the item stack itself
 * (`IInventoryItem.abilities`), so they travel with the weapon — dropped,
 * picked up, handed to a friend (who can only use the ones they have
 * learned themselves). See `@/ItemAbilities` for the rules.
 */
export interface IItemAbilitySlots {
  readonly tree_id: SkillTreeId;
  readonly count: number;
}

/** The most abilities any weapon holds (bounds the item schema). */
export const MAX_ITEM_ABILITY_SLOTS = 4 as const satisfies number;
