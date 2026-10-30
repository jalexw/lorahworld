// skill-wiki-contents.ts
//
// The skills page's index: a row per skill tree, in the page's order (by
// category), linking each of its skills — an ability with its icon.

import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import {
  listSkillTreesInCategory,
  listSkillsInTree,
  skillTreeCategoryIds,
  type SkillDefinition,
  type SkillTreeCategoryId,
} from "@lorahworld/common/SkillTrees";
import type { IWikiLink } from "./farming-wiki-links";
import { skillTreeWikiAnchorId, skillWikiAnchorId } from "./skill-wiki-stats";
import { inPageWikiHref, wikiSectionAnchorId, type IWikiContentsGroup } from "./wiki-contents";

/** Anchor id of a category's section on the skills page: `skills-magic`. */
export function skillTreeCategoryWikiAnchorId(category: SkillTreeCategoryId): string {
  return wikiSectionAnchorId("skills", category);
}

/** A skill's chip in the skills page's own index. */
export function skillContentsLink(skill: SkillDefinition): IWikiLink {
  return {
    href: inPageWikiHref(skillWikiAnchorId(skill.skill_id)),
    label: skill.display_name,
    icon_path: skill.kind === "ability" ? describeSkillAbility(skill.ability).icon_path : undefined,
  };
}

/** The skills page's index: every tree and its skills. */
export function listSkillWikiContents(): IWikiContentsGroup[] {
  return skillTreeCategoryIds.flatMap((category) =>
    listSkillTreesInCategory(category).map((tree) => ({
      title: tree.display_name,
      href: inPageWikiHref(skillTreeWikiAnchorId(tree.tree_id)),
      links: listSkillsInTree(tree.tree_id).map(skillContentsLink),
    })),
  );
}
