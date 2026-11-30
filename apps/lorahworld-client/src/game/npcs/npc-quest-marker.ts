// npc-quest-marker.ts
//
// Who has something for the player, and what: the NPC their tutorial step
// sends them to talk to (a `talk` goal), and a villager with a quest on
// offer, wear a gold "!"; a villager waiting for a quest the player has
// done wears a gold "?". Pure, from what the server last announced (the
// tutorial status, the quest log) and what the player carries.

import { getTutorialStepDefinition } from "@lorahworld/common/Tutorial";
import type { NpcTypeId } from "@lorahworld/common/Npcs";
import type { AnnounceTutorialStatusEvent } from "@lorahworld/common/SocketEvents";
import { questGiverMarker, type IQuestLog, type TCountQuestIngredient } from "@lorahworld/common/Quests";

/** The NPC type the player's step waits on them to talk to, or null. */
export function questNpcTypeId(
  status: Pick<AnnounceTutorialStatusEvent, "step_id"> | null,
): NpcTypeId | null {
  if (!status) {
    return null;
  }
  const goal = getTutorialStepDefinition(status.step_id).goal;
  return goal.kind === "talk" ? goal.npc_type_id : null;
}

/** The marker over an NPC: "!" (something on offer, or the tutorial's next talk), "?" (a quest to hand in), or none. */
export type TNpcMarker = "!" | "?" | null;

export function npcMarker(
  npc_type_id: NpcTypeId,
  tutorial_npc_type_id: NpcTypeId | null,
  log: IQuestLog,
  countIngredient: TCountQuestIngredient,
): TNpcMarker {
  if (npc_type_id === tutorial_npc_type_id) {
    return "!";
  }
  const marker = questGiverMarker(log, npc_type_id, countIngredient);
  return marker === "ready" ? "?" : marker === "available" ? "!" : null;
}
