// quest-wiki-stats.ts
//
// What the wiki's Quests page says of each quest (see
// @lorahworld/common/Quests), read from the registries: who gives it and
// where, what it asks, what it pays (items, linked to their entries, and
// experience), whether it can be taken again, and what must be done first.
// Pure.

import {
  describeQuestObjective,
  getQuestDefinition,
  listQuests,
  type IQuestDefinition,
} from "@lorahworld/common/Quests";
import { getNpcTypeDefinition, type NpcTypeId } from "@lorahworld/common/Npcs";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import type { WikiStat } from "./wiki-stat-list";
import { itemWikiLink, type IWikiLink } from "./farming-wiki-links";
import { formatNumber } from "./stat-formatting";
import { describeNpcVillages, npcWikiAnchorId, PEOPLE_WIKI_HREF } from "./npc-wiki-stats";

export const QUESTS_WIKI_HREF = "/docs/quests" as const satisfies string;

export function questWikiAnchorId(quest_id: string): string {
  return `quest-${quest_id.replaceAll("_", "-")}`;
}

/** The NPC types that give quests, in the order their first quest is listed. */
export function listQuestGivers(): NpcTypeId[] {
  return [...new Set(listQuests().map((quest) => quest.giver))];
}

/** The items a quest pays, as wiki links. */
export function listQuestRewardLinks(quest: IQuestDefinition): IWikiLink[] {
  return quest.rewards.items.map(({ item_type_id, quantity }) => {
    const link = itemWikiLink(getItemTypeDefinition(item_type_id));
    return quantity > 1 ? { ...link, label: `${link.label} ×${formatNumber(quantity)}` } : link;
  });
}

/** Where the giver of a quest is, as a link to their People entry. */
export function questGiverLink(quest: IQuestDefinition): IWikiLink {
  return {
    href: `${PEOPLE_WIKI_HREF}#${npcWikiAnchorId(quest.giver)}`,
    label: getNpcTypeDefinition(quest.giver).display_name,
  };
}

export function buildQuestWikiStats(quest: IQuestDefinition): WikiStat[] {
  const giver = getNpcTypeDefinition(quest.giver);
  const experience = (quest.rewards.experience ?? [])
    .map(({ tree_id, amount }) => `${formatNumber(amount)} ${getSkillTreeDefinition(tree_id).display_name}`)
    .join(", ");
  return [
    {
      label: "Given by",
      value: `The ${giver.display_name} — ${describeNpcVillages(giver) ?? "nowhere yet"}`,
      hint: "Any village's one: take it from one and hand it in to another",
    },
    { label: "Objective", value: describeQuestObjective(quest.objective) },
    ...(quest.objective.kind === "gather"
      ? [{ label: "Handed over", value: "Yes", hint: "The giver takes the items when you hand the quest in" }]
      : []),
    ...(experience ? [{ label: "Experience", value: experience, hint: "Paid into your skill trees as you hand it in" }] : []),
    ...((quest.requires ?? []).length > 0
      ? [
          {
            label: "Offered after",
            value: (quest.requires ?? []).map((id) => getQuestDefinition(id).display_name).join(", "),
          },
        ]
      : []),
    {
      label: "Repeatable",
      value: quest.repeatable ? "Yes — a standing order" : "No — once only",
    },
  ];
}
