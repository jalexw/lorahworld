// npc-dialog-context.ts
//
// What an NPC's dialog conditions ask about a player (see
// `@/Npcs/dialog/dialog-conditions.ts`), read from the game state: their
// step in the tutorial, what they carry, where their quests stand.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { IDialogContext } from "@/Npcs/dialog/dialog-conditions";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import { getQuestStatus } from "@/Quests/quest-status";
import type { QuestId } from "@/Quests/QuestId";
import { playerQuestIngredientCounter, playerQuestLog } from "../quests/player-quests";

export function dialogContextFor(
  state: Pick<ILorahworldServerGameState, "tutorial" | "player_inventories" | "player_quests">,
  uid: string,
): IDialogContext {
  return {
    tutorial_step_id: state.tutorial?.progress[uid]?.step_id ?? null,
    countItem: (item_type_id: ItemTypeId): number => {
      const slots = state.player_inventories[uid]?.slots;
      return slots ? countItemsOfType(slots, item_type_id) : 0;
    },
    questStatus: (quest_id: QuestId) =>
      getQuestStatus(playerQuestLog(state, uid), quest_id, playerQuestIngredientCounter(state, uid)),
  };
}
