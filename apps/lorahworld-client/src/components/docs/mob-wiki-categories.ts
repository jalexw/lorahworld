// mob-wiki-categories.ts
//
// The mobs page's sections: the overworld's monsters, its animals, the
// monsters only ever met in a dungeon, and the tutorial's training dummies.

import {
  listMobTypeDefinitions,
  type MobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import type { IWikiLink } from "./farming-wiki-links";
import { listDungeonOnlyMobTypes, mobWikiAnchorId } from "./mob-wiki-stats";
import {
  groupWikiEntries,
  inPageWikiHref,
  wikiSectionAnchorId,
  type IWikiSection,
} from "./wiki-contents";

export const mobWikiCategoryIds = [
  "monsters",
  "animals",
  "dungeon_monsters",
  "training",
] as const satisfies readonly string[];

export type MobWikiCategoryId = (typeof mobWikiCategoryIds)[number];

export const MOB_WIKI_CATEGORY_NAMES: Record<MobWikiCategoryId, string> = {
  monsters: "Monsters",
  animals: "Animals",
  dungeon_monsters: "Dungeon monsters",
  training: "Training",
};

/** Anchor id of a category's section on the mobs page: `mobs-dungeon-monsters`. */
export function mobWikiCategoryAnchorId(category: MobWikiCategoryId): string {
  return wikiSectionAnchorId("mobs", category);
}

/**
 * Every mob type, filed under its category: the training dummies, then the
 * dungeon-only, then by temperament.
 */
export function listMobWikiSections(
  mobs: readonly MobTypeDefinition[] = listMobTypeDefinitions(),
): IWikiSection<MobTypeDefinition>[] {
  const dungeonOnly: ReadonlySet<MobTypeId> = new Set(
    listDungeonOnlyMobTypes().map((mob) => mob.mob_type_id),
  );
  const categoryOf = (mob: MobTypeDefinition): MobWikiCategoryId => {
    if (mob.stationary) {
      return "training";
    }
    if (dungeonOnly.has(mob.mob_type_id)) {
      return "dungeon_monsters";
    }
    return mob.temperament === "passive" ? "animals" : "monsters";
  };
  return groupWikiEntries(mobs, mobWikiCategoryIds, categoryOf).map(({ key, entries }) => ({
    anchor_id: mobWikiCategoryAnchorId(key),
    title: MOB_WIKI_CATEGORY_NAMES[key],
    entries,
  }));
}

/** A mob's chip in the mobs page's own index. */
export function mobContentsLink(mob: MobTypeDefinition): IWikiLink {
  return { href: inPageWikiHref(mobWikiAnchorId(mob.mob_type_id)), label: mob.display_name };
}
