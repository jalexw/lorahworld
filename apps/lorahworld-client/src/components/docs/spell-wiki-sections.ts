// spell-wiki-sections.ts
//
// The spells page's sections: a school per section, in the skill tree
// registry's order, each holding its spells in the spell registry's order.

import { listSpellDefinitions, type SpellDefinition } from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  listSkillTreeDefinitions,
  type SkillTreeId,
} from "@lorahworld/common/SkillTrees";
import type { IWikiLink } from "./farming-wiki-links";
import { spellWikiAnchorId } from "./spell-wiki-stats";
import {
  groupWikiEntries,
  inPageWikiHref,
  wikiSectionAnchorId,
  type IWikiSection,
} from "./wiki-contents";

/** Anchor id of a school's section on the spells page: `spell-school-fire-magic`. */
export function spellSchoolWikiAnchorId(tree_id: SkillTreeId): string {
  return wikiSectionAnchorId("spell-school", tree_id);
}

export interface ISpellSchoolWikiSection extends IWikiSection<SpellDefinition> {
  /** The school's skill tree, which every spell in the section trains. */
  tree_id: SkillTreeId;
}

/** Every spell, filed under the school (skill tree) it trains. */
export function listSpellWikiSections(
  spells: readonly SpellDefinition[] = listSpellDefinitions(),
): ISpellSchoolWikiSection[] {
  const schools: SkillTreeId[] = listSkillTreeDefinitions().map((tree) => tree.tree_id);
  return groupWikiEntries(spells, schools, (spell) => spell.skill_tree_id).map(
    ({ key, entries }) => ({
      tree_id: key,
      anchor_id: spellSchoolWikiAnchorId(key),
      title: getSkillTreeDefinition(key).display_name,
      entries,
    }),
  );
}

/** A spell's chip in the spells page's own index. */
export function spellContentsLink(spell: SpellDefinition): IWikiLink {
  return {
    href: inPageWikiHref(spellWikiAnchorId(spell.spell_id)),
    label: spell.display_name,
    icon_path: spell.icon_path,
  };
}
