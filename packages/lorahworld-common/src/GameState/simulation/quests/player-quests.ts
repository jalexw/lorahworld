// player-quests.ts
//
// Each player's quest log in the game state (`state.player_quests`, see
// @/Quests): set from what the character carries as they join, gone with
// their snapshot as they leave, and read by their dialogs, the objectives'
// counting and the broadcast.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import { EMPTY_QUEST_LOG, cloneQuestLog, isQuestLogEmpty, type IQuestLog } from "@/Quests/QuestLog";
import type { TCountQuestIngredient } from "@/Quests/quest-objectives";
import { countIngredientInSlots } from "@/Crafting/crafting-ingredients";

/** A player's quest log (empty for none, or a uid not in the game). */
export function playerQuestLog(
  state: Pick<ILorahworldServerGameState, "player_quests">,
  uid: string,
): IQuestLog {
  return state.player_quests?.[uid] ?? EMPTY_QUEST_LOG;
}

/** Record a player's quest log (an empty one forgets it). */
export function setPlayerQuestLog(
  state: Pick<ILorahworldServerGameState, "player_quests">,
  uid: string,
  log: IQuestLog,
): void {
  if (!isQuestLogEmpty(log)) {
    (state.player_quests ??= {})[uid] = cloneQuestLog(log);
  } else if (state.player_quests) {
    delete state.player_quests[uid];
  }
}

/** How many of a gathering quest's items a player carries. */
export function playerQuestIngredientCounter(
  state: Pick<ILorahworldServerGameState, "player_inventories">,
  uid: string,
): TCountQuestIngredient {
  return (ingredient) => {
    const slots = state.player_inventories[uid]?.slots;
    return slots ? countIngredientInSlots(slots, ingredient) : 0;
  };
}
