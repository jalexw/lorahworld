// skill-grimoires.ts
//
// Which skills are learned from grimoires, read off the skill registry
// (each such ability skill names its book as `grimoire`), so a grimoire
// item needs no field of its own: its right click and its wiki entry look
// the skill up here.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { isAbilitySkill, type AbilitySkillDefinition } from "./SkillDefinition";
import { SKILLS } from "./skill-registry";

/** Every skill that must be learned from a grimoire, registry order. */
export function listGrimoireSkills(): readonly AbilitySkillDefinition[] {
  return Object.values(SKILLS).filter(
    (skill): skill is AbilitySkillDefinition => isAbilitySkill(skill) && !!skill.grimoire,
  );
}

/** The skill a grimoire teaches, or null for an item that is no grimoire. */
export function findSkillTaughtByGrimoire(
  item_type_id: ItemTypeId,
): AbilitySkillDefinition | null {
  return listGrimoireSkills().find((skill) => skill.grimoire === item_type_id) ?? null;
}
