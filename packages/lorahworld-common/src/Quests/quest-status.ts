// quest-status.ts
//
// Where a quest stands for a player, from their quest log (and, for a
// gathering quest, what they carry): `locked` (a quest it requires is not
// handed in yet), `available` (on offer from its giver), `active` (taken
// on, not done), `ready` (done — back to the giver to hand it in) or
// `completed` (handed in, and not one to take again). A giver's dialog
// asks after it (`quest_status` conditions); the client marks the giver
// "!" (something on offer) or "?" (something to hand in). Pure.

import type { IQuestDefinition } from "./QuestDefinition";
import type { IQuestLog } from "./QuestLog";
import type { QuestId } from "./QuestId";
import { getQuestDefinition, listQuestsGivenBy } from "./registry";
import { isQuestObjectiveMet, type TCountQuestIngredient } from "./quest-objectives";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";

export const questStatuses = ["locked", "available", "active", "ready", "completed"] as const;

export type TQuestStatus = (typeof questStatuses)[number];

export function getQuestStatus(
  log: IQuestLog,
  quest_id: QuestId,
  countIngredient: TCountQuestIngredient,
): TQuestStatus {
  const quest: IQuestDefinition = getQuestDefinition(quest_id);
  const active = log.active.find((entry) => entry.quest_id === quest_id);
  if (active) {
    return isQuestObjectiveMet(quest, active.progress, countIngredient) ? "ready" : "active";
  }
  if (!quest.repeatable && log.completed.includes(quest_id)) {
    return "completed";
  }
  if ((quest.requires ?? []).some((required) => !log.completed.includes(required))) {
    return "locked";
  }
  return "available";
}

/** What a giver has for a player: something to hand in, else something on offer, else nothing. */
export type TQuestGiverMarker = "ready" | "available" | null;

export function questGiverMarker(
  log: IQuestLog,
  npc_type_id: NpcTypeId,
  countIngredient: TCountQuestIngredient,
): TQuestGiverMarker {
  const statuses = listQuestsGivenBy(npc_type_id).map((quest) =>
    getQuestStatus(log, quest.quest_id, countIngredient),
  );
  if (statuses.includes("ready")) {
    return "ready";
  }
  return statuses.includes("available") ? "available" : null;
}
