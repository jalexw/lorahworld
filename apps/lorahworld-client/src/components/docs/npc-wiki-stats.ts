// npc-wiki-stats.ts
//
// What the wiki's People page says of each NPC type (see
// @lorahworld/common/Npcs), read from the registries: where they stand
// (the tutorial vale's posts), how much they have to say, the tutorial
// steps that send a player to talk to them, what they wear and hold, and
// what they hand over — through their dialog's replies, and through the
// tutorial steps those replies finish (Brannoc's kit). Pure.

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
        } else {
          given.push(...(getTutorialStepDefinition(action.step_id).grants ?? []));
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

export function buildNpcWikiStats(definition: INpcTypeDefinition): WikiStat[] {
  const nodes = Object.values(definition.dialog.nodes);
  const replies: number = nodes.reduce((sum, node) => sum + node.choices.length, 0);
  const posted: boolean = VALLEY_NPC_POSTS.some((post) => post.npc_type_id === definition.npc_type_id);
  const steps = listNpcTutorialSteps(definition);
  return [
    { label: "Found in", value: posted ? TUTORIAL_WORLD_NAME : "Nowhere yet" },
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
