// spell-wiki-links.ts
//
// Where a spell comes from, read off the item and skill registries rather
// than listed on the spell: the skill that teaches it, the grimoire that
// skill is learned from, and the items that cast it (or, for a taught
// spell, the weapons it binds to) — plus the anchors the wiki links by.

import type { SpellDefinition } from "@lorahworld/common/Combat";
import {
  getSkillGrimoire,
  isAbilitySkill,
  SKILLS,
  type AbilitySkillDefinition,
} from "@lorahworld/common/SkillTrees";
import {
  getItemTypeDefinition,
  listItemTypeDefinitions,
  type ItemTypeDefinition,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";

/** Anchor id for a spell's entry, so items can link straight to it. */
export function spellWikiAnchorId(spell_id: string): string {
  return `spell-${spell_id}`;
}

/** Anchor id for an item's entry. */
export function itemWikiAnchorId(item_type_id: ItemTypeId): string {
  return `item-${item_type_id}`;
}

/** The ability skill that teaches a spell, or null for a focus's own spell. */
export function findSkillTeachingSpell(
  spell_id: SpellDefinition["spell_id"],
): AbilitySkillDefinition | null {
  return (
    Object.values(SKILLS).find(
      (skill): skill is AbilitySkillDefinition =>
        isAbilitySkill(skill) &&
        skill.ability.kind === "spell" &&
        skill.ability.spell_id === spell_id,
    ) ?? null
  );
}

/**
 * The grimoire a spell's skill must be learned from, or null for a spell
 * any trainee of its school can learn (or a focus's own).
 */
export function findSpellGrimoire(
  spell_id: SpellDefinition["spell_id"],
): ItemTypeDefinition | null {
  const teacher = findSkillTeachingSpell(spell_id);
  const grimoire: ItemTypeId | null = teacher ? getSkillGrimoire(teacher) : null;
  return grimoire ? getItemTypeDefinition(grimoire) : null;
}

/**
 * The item types that cast a spell when used, on either click — or, for a
 * spell a school's tree teaches, the weapons that can be taught it. Derived
 * from the item and skill registries rather than listed on the spell, so a
 * new spell focus shows up on the spell's wiki entry for free.
 */
export function listItemTypesCastingSpell(
  spell_id: SpellDefinition["spell_id"],
): ItemTypeDefinition[] {
  const teacher = findSkillTeachingSpell(spell_id);
  return listItemTypeDefinitions().filter(
    (item: ItemTypeDefinition): boolean =>
      (item.use_action?.kind === "spell" &&
        (item.use_action.spell_id === spell_id ||
          item.use_action.secondary_spell_id === spell_id)) ||
      (teacher !== null && item.ability_slots?.tree_id === teacher.tree_id),
  );
}
