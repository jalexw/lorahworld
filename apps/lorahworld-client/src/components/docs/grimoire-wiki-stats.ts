// grimoire-wiki-stats.ts
//
// What the wiki says about a grimoire (`use_action: study`): the spell it
// teaches — read off the skill registry (the ability skill that names the
// book as its `grimoire`), so a book needs no field of its own — how it is
// used, and links to the spell and the skill.

import {
  findSkillTaughtByGrimoire,
  getSkillTreeDefinition,
} from "@lorahworld/common/SkillTrees";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import type { ItemTypeDefinition, ItemTypeId } from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import type { IWikiLink } from "./farming-wiki-links";
import { spellWikiAnchorId } from "./spell-wiki-links";
import { skillWikiAnchorId } from "./skill-wiki-stats";

/** Whether an item is a grimoire — a book some skill must be learned from. */
export function isGrimoireItem(item_type_id: ItemTypeId): boolean {
  return findSkillTaughtByGrimoire(item_type_id) !== null;
}

/** What a grimoire teaches, how it is opened, and that it is never used up. */
export function buildGrimoireWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const skill = findSkillTaughtByGrimoire(definition.item_type_id);
  if (!skill) {
    return [
      {
        label: "Teaches",
        value: "Nothing yet",
        hint: "No skill names this book as its grimoire",
      },
    ];
  }
  const tree = getSkillTreeDefinition(skill.tree_id);
  return [
    {
      label: "Teaches",
      value: describeSkillAbility(skill.ability).display_name,
      hint: `The ${skill.display_name} skill, row ${skill.tier} of ${tree.display_name}: its point can only be spent while this book is in your inventory`,
    },
    {
      label: "Right click",
      value: "Opens the skills dialog",
      hint: `On ${tree.display_name}, where the spell it teaches waits`,
    },
    {
      label: "Used up",
      value: "Never",
      hint: "Learning from it keeps the book: pass it round your party, or keep it for after a reset",
    },
  ];
}

/** Links from a grimoire's entry to the spell it teaches and the skill that learns it. */
export function listGrimoireWikiLinks(definition: ItemTypeDefinition): IWikiLink[] {
  const skill = findSkillTaughtByGrimoire(definition.item_type_id);
  if (!skill) {
    return [];
  }
  const ability = describeSkillAbility(skill.ability);
  const links: IWikiLink[] = [];
  if (skill.ability.kind === "spell") {
    links.push({
      href: `/docs/spells#${spellWikiAnchorId(skill.ability.spell_id)}`,
      label: ability.display_name,
      icon_path: ability.icon_path,
    });
  }
  links.push({
    href: `/docs/skills#${skillWikiAnchorId(skill.skill_id)}`,
    label: `${skill.display_name} (${getSkillTreeDefinition(skill.tree_id).display_name})`,
  });
  return links;
}
