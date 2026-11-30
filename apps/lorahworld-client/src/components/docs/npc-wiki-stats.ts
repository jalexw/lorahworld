// npc-wiki-stats.ts
//
// What the wiki's People page says of each NPC type (see
// @lorahworld/common/Npcs), read from the registries: where they stand
// (the tutorial vale's posts, or the villages that have them), how much
// they have to say, the tutorial steps that send a player to talk to them,
// the quests they give, what they wear and hold, and what they hand over —
// through their dialog's replies, the tutorial steps those replies finish
// (Brannoc's kit) and the quests they pay out. Pure.

import {
  NPC_TALK_REACH,
  type IDialogItemGrant,
  type INpcTypeDefinition,
} from "@lorahworld/common/Npcs";
import { equipmentSlotIds } from "@lorahworld/common/Equipment";
import { getItemTypeDefinition, type ItemTypeId } from "@lorahworld/common/Inventory";
import {
  TUTORIAL_STEPS,
  TUTORIAL_WORLD_NAME,
  VALLEY_NPC_POSTS,
  getTutorialStepDefinition,
  type ITutorialStepDefinition,
} from "@lorahworld/common/Tutorial";
import { listStructureDefinitions } from "@lorahworld/common/Structures";
import { getQuestDefinition, listQuestsGivenBy } from "@lorahworld/common/Quests";
import type { WikiStat } from "./wiki-stat-list";
import { itemWikiLink, type IWikiLink } from "./farming-wiki-links";
import { formatNumber } from "./stat-formatting";

export const PEOPLE_WIKI_HREF = "/docs/people" as const satisfies string;

export function npcWikiAnchorId(npc_type_id: string): string {
  return `npc-${npc_type_id.replaceAll("_", "-")}`;
}

/** The tutorial steps that send a player to talk to this NPC. */
export function listNpcTutorialSteps(definition: INpcTypeDefinition): ITutorialStepDefinition[] {
  return TUTORIAL_STEPS.filter(
    (step) => step.goal.kind === "talk" && step.goal.npc_type_id === definition.npc_type_id,
  );
}

/** Everything the NPC hands over: their replies' gifts and the grants of the steps those replies finish. */
export function listNpcGiftLinks(definition: INpcTypeDefinition): IWikiLink[] {
  const given: IDialogItemGrant[] = [];
  for (const node of Object.values(definition.dialog.nodes)) {
    for (const choice of node.choices) {
      for (const action of choice.actions ?? []) {
        if (action.kind === "give_items") {
          given.push(...action.items);
        } else if (action.kind === "finish_tutorial_step") {
          given.push(...(getTutorialStepDefinition(action.step_id).grants ?? []));
        } else if (action.kind === "complete_quest") {
          given.push(...getQuestDefinition(action.quest_id).rewards.items);
        }
      }
    }
  }
  const ids: ItemTypeId[] = [...new Set(given.map((item) => item.item_type_id))];
  return ids.map((id) => itemWikiLink(getItemTypeDefinition(id)));
}

/** What they wear (slot by slot) and hold. */
export function listNpcOutfitLinks(definition: INpcTypeDefinition): IWikiLink[] {
  const ids: ItemTypeId[] = equipmentSlotIds.flatMap((slot) => {
    const worn = definition.equipment[slot];
    return worn ? [worn.item_type_id] : [];
  });
  if (definition.held_item_type_id) {
    ids.push(definition.held_item_type_id);
  }
  return [...new Set(ids)].map((id) => itemWikiLink(getItemTypeDefinition(id)));
}

/** "Every village (always), the spawn town": the kinds of village an NPC lives in, and how often. */
export function describeNpcVillages(definition: INpcTypeDefinition): string | null {
  const homes: string[] = [];
  for (const structure of listStructureDefinitions()) {
    if (structure.layout !== "village") continue;
    const resident = structure.village.residents.find((entry) => entry.npc_type_id === definition.npc_type_id);
    if (!resident) continue;
    homes.push(
      structure.structure_id === "town"
        ? "the spawn town"
        : resident.chance >= 1
          ? "every village"
          : `${Math.round(resident.chance * 100)}% of villages`,
    );
  }
  return homes.length > 0 ? homes.join(", ") : null;
}

export function buildNpcWikiStats(definition: INpcTypeDefinition): WikiStat[] {
  const nodes = Object.values(definition.dialog.nodes);
  const replies: number = nodes.reduce((sum, node) => sum + node.choices.length, 0);
  const posted: boolean = VALLEY_NPC_POSTS.some((post) => post.npc_type_id === definition.npc_type_id);
  const villages: string | null = describeNpcVillages(definition);
  const steps = listNpcTutorialSteps(definition);
  const quests = listQuestsGivenBy(definition.npc_type_id);
  return [
    {
      label: "Found in",
      value: posted ? TUTORIAL_WORLD_NAME : (villages ?? "Nowhere yet"),
      ...(villages ? { hint: "They come out to their posts as you near a village, and go home once nobody is about" } : {}),
    },
    ...(quests.length > 0
      ? [
          {
            label: "Quests",
            value: quests.map((quest) => quest.display_name).join(", "),
            hint: "A gold ! floats over them while they have one on offer for you, a gold ? while one you have done waits to be handed in",
          },
        ]
      : []),
    {
      label: "Conversation",
      value: `${formatNumber(nodes.length)} things to say, ${formatNumber(replies)} replies`,
      hint: "Where a talk begins, and which replies are offered, depend on how far through the tutorial you are and what you carry.",
    },
    ...(steps.length > 0
      ? [{ label: "Tutorial step", value: steps.map((step) => step.title).join(", "), hint: "A gold ! floats over them while this is your step." }]
      : []),
    {
      label: "Talking reach",
      value: `${formatNumber(NPC_TALK_REACH)} blocks`,
      hint: "Look at them and right click — or tap Use — from no farther than this.",
    },
  ];
}
